// /login malibu: sign in through the browser (RFC 8628 device flow) or paste a
// key. The device code and the key are secrets: they go only to
// api.malibu.tech, never into a message, and redirects are refused.

import { MALIBU_BASE_URL } from "./config.mjs";

export const MALIBU_CONSOLE_KEYS_URL = "https://malibu.tech/console/keys";
export const MALIBU_CONNECT_URL = "https://malibu.tech/console/connect";

const REQUEST_TIMEOUT_MS = 20000;
const USAGE_TIMEOUT_MS = 5000;
const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

const signalFor = (signal, timeoutMs) => {
  const timeout = AbortSignal.timeout(timeoutMs);
  return signal ? AbortSignal.any([timeout, signal]) : timeout;
};

async function readJson(res) {
  try {
    return await res.json();
  } catch {
    return undefined;
  }
}

function post(fetchImpl, path, body, signal) {
  return fetchImpl(`${MALIBU_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
    redirect: "error",
    signal: signalFor(signal, REQUEST_TIMEOUT_MS),
  });
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

// Reduces what people paste to the key: `export MALIBU_API_KEY="mp_..."`,
// `MALIBU_API_KEY=mp_...`, a quoted key, or the key itself.
export function normalizePastedKey(raw) {
  let text = typeof raw === "string" ? raw.trim() : "";
  text = text.replace(/^(?:export\s+)?[A-Za-z_][A-Za-z0-9_]*\s*=\s*/, "").replace(/;\s*$/, "").trim();
  const quoted = /^(["'`])(.*)\1$/.exec(text);
  return (quoted ? quoted[2] : text).trim();
}

// "Free allowance: ..." from GET /v1/usage, or undefined when the account has
// none or the read fails. The numbers and the reset time are the server's.
export function formatAllowance(usage, { locale, timeZone } = {}) {
  const quota = usage?.quota;
  const limit = quota?.daily_tokens_limit;
  if (!Number.isFinite(limit) || limit <= 0) return undefined;
  const left = Number.isFinite(quota.daily_tokens_remaining) ? quota.daily_tokens_remaining : limit;
  const reset = new Date(quota.resets_at ?? NaN);
  const when = Number.isNaN(reset.getTime())
    ? ""
    : `, resets ${reset.toLocaleString(locale, { weekday: "short", hour: "numeric", minute: "2-digit", timeZone, timeZoneName: "short" })}`;
  return `Free allowance: ${left.toLocaleString(locale)} of ${limit.toLocaleString(locale)} tokens left today${when}.`;
}

export async function fetchAllowance(apiKey, fetchImpl = fetch) {
  try {
    const res = await fetchImpl(`${MALIBU_BASE_URL}/usage`, {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(USAGE_TIMEOUT_MS),
    });
    return res.ok ? formatAllowance(await readJson(res)) : undefined;
  } catch {
    return undefined;
  }
}

// Shows the allowance and its reset, once per daily window, when a request is
// refused for quota. The gateway refuses a request whose prompt plus maximum
// output does not fit, so tokens can still be left. A quota refusal carries
// X-RateLimit-* and, unlike a busy reply, no Retry-After.
export function createAllowanceNotice() {
  let notifiedFor;
  return ({ status, headers }, ctx) => {
    if (status !== 429 || !ctx?.hasUI || ctx.model?.provider !== "malibu") return;
    const h = new Headers(headers);
    const [limit, remaining, reset] = ["limit", "remaining", "reset"].map((name) => Number(h.get(`x-ratelimit-${name}`) ?? NaN));
    if (h.has("retry-after") || !(limit > 0) || !(remaining >= 0) || !(reset > 0) || notifiedFor === reset) return;
    notifiedFor = reset;
    const allowance = formatAllowance({
      quota: { daily_tokens_limit: limit, daily_tokens_remaining: remaining, resets_at: reset * 1000 },
    });
    ctx.ui.notify(`Not enough free allowance for this request. ${allowance} Add balance at https://malibu.tech/console/balance to keep going.`, "warning");
  };
}

// Returns the approval link only when it is on the Malibu connect page, so a
// bad reply cannot send the user anywhere else.
function connectUrl(value) {
  try {
    const url = new URL(value);
    const base = new URL(MALIBU_CONNECT_URL);
    return url.origin === base.origin && url.pathname.replace(/\/$/, "") === base.pathname ? url.href : MALIBU_CONNECT_URL;
  } catch {
    return MALIBU_CONNECT_URL;
  }
}

// Returns the new API key, or undefined when sign-in could not be started and
// the caller should offer the paste flow. Throws once a started sign-in ends
// without a key.
async function deviceSignIn(callbacks, fetchImpl, wait, now) {
  const { signal } = callbacks;
  callbacks.onProgress?.("Contacting Malibu...");
  let start;
  try {
    const res = await post(fetchImpl, "/auth/device/start", { client_name: "pi" }, signal);
    start = res.ok ? await readJson(res) : undefined;
  } catch {
    signal?.throwIfAborted();
  }
  if (typeof start?.device_code !== "string" || typeof start?.user_code !== "string") return undefined;

  let interval = Math.max(Number(start.interval) || 5, 1);
  const expiresIn = Number(start.expires_in) || 600;
  callbacks.onDeviceCode({
    userCode: start.user_code,
    verificationUri: connectUrl(start.verification_uri_complete ?? start.verification_uri),
    intervalSeconds: interval,
    expiresInSeconds: expiresIn,
  });
  callbacks.onProgress?.("Approve the code in your browser.");

  let deadline = now() + expiresIn * 1000;
  while (now() < deadline) {
    await wait(interval * 1000, signal);
    let res;
    let body;
    try {
      res = await post(fetchImpl, "/auth/device/poll", { device_code: start.device_code }, signal);
      body = await readJson(res);
    } catch {
      signal?.throwIfAborted();
      continue; // network trouble: keep polling until the code expires
    }
    if (res.ok) {
      if (typeof body?.api_key === "string" && body.api_key) return body.api_key;
      throw new Error(`Malibu approved the sign-in but returned no key. Revoke it at ${MALIBU_CONSOLE_KEYS_URL} and try again.`);
    }
    switch (body?.error) {
      case "slow_down":
        interval = Math.max(interval + 5, Number(body.interval) || 0);
        break;
      case "access_denied":
        throw new Error("Malibu sign-in was denied in the browser.");
      case "expired_token":
        deadline = 0;
        break;
      case "invalid_grant":
        throw new Error(`This Malibu sign-in is no longer valid. If you approved it, revoke the unused key at ${MALIBU_CONSOLE_KEYS_URL}, then run /login malibu again.`);
      default: // authorization_pending, or a server error worth retrying
        break;
    }
  }
  throw new Error("The Malibu sign-in code expired. Run /login malibu again.");
}

async function pasteKey(callbacks, fetchImpl) {
  callbacks.onAuth?.({
    url: MALIBU_CONSOLE_KEYS_URL,
    instructions: "Create an API key at malibu.tech/console/keys and paste it below.",
  });
  const apiKey = normalizePastedKey(
    await callbacks.onPrompt({ message: "Paste your Malibu API key (mp_...):", placeholder: "mp_..." }),
  );
  if (!apiKey) throw new Error("Malibu API key is required.");
  callbacks.onProgress?.("Checking the API key...");
  const res = await fetchImpl(`${MALIBU_BASE_URL}/models`, {
    method: "GET",
    headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
    redirect: "error",
    signal: signalFor(callbacks.signal, REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Malibu API key validation failed (HTTP ${res.status}).`);
  return apiKey;
}

export function createMalibuOAuth(fetchImpl = fetch, { wait = sleep, now = Date.now, onSignedIn } = {}) {
  return {
    name: "Malibu",
    async login(callbacks) {
      // Older Pi versions have no device-code or selection UI: paste a key.
      const canSignIn = typeof callbacks.onDeviceCode === "function";
      let method = canSignIn ? "browser" : "paste";
      if (canSignIn && typeof callbacks.onSelect === "function") {
        method = await callbacks.onSelect({
          message: "Sign in to Malibu",
          options: [
            { id: "browser", label: "Sign in with your browser" },
            { id: "paste", label: "Paste an API key" },
          ],
        });
        if (!method) throw new Error("Login cancelled");
      }
      let apiKey;
      if (method === "browser") {
        apiKey = await deviceSignIn(callbacks, fetchImpl, wait, now);
        if (!apiKey) callbacks.onProgress?.("Browser sign-in is not available right now. Paste an API key instead.");
      }
      apiKey ??= await pasteKey(callbacks, fetchImpl);
      // Return the key at once: anything awaited here could lose it on cancel.
      onSignedIn?.(apiKey);
      return { access: apiKey, refresh: apiKey, expires: Date.now() + YEAR_MS };
    },
    async refreshToken(credentials, signal) {
      signal?.throwIfAborted?.();
      return credentials;
    },
    getApiKey(credentials) {
      return credentials.access;
    },
  };
}
