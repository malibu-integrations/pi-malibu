import assert from "node:assert/strict";
import test from "node:test";
import { MALIBU_BASE_URL } from "../src/config.mjs";
import {
  createAllowanceNotice,
  createMalibuOAuth,
  fetchAllowance,
  formatAllowance,
  MALIBU_CONNECT_URL,
  MALIBU_CONSOLE_KEYS_URL,
  normalizePastedKey,
} from "../src/login.mjs";

const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
const START = {
  device_code: "mdc_SECRET",
  user_code: "BCDF-GHJK",
  verification_uri: MALIBU_CONNECT_URL,
  verification_uri_complete: `${MALIBU_CONNECT_URL}?code=BCDF-GHJK`,
  expires_in: 600,
  interval: 5,
};
const USAGE = { quota: { daily_tokens_limit: 1000000, daily_tokens_remaining: 1000000, resets_at: "2026-12-23T00:00:00Z" } };

function harness({ start = () => json(START), polls = [], usage = () => json(USAGE), models = () => json({ data: [] }), method = "browser", pasted = "mp_pasted" } = {}) {
  const log = { requests: [], shown: [], waits: [], signedIn: [], time: 0 };
  const fetchImpl = async (url, init) => {
    log.requests.push([url.slice(MALIBU_BASE_URL.length), init]);
    if (url.endsWith("/auth/device/start")) return start();
    if (url.endsWith("/auth/device/poll")) return (polls.shift() ?? (() => json({ error: "authorization_pending", interval: 5 }, 400)))();
    if (url.endsWith("/usage")) return usage();
    return models();
  };
  const oauth = createMalibuOAuth(fetchImpl, {
    wait: async (ms) => { log.waits.push(ms); log.time += ms; },
    now: () => log.time,
    onSignedIn: (key) => log.signedIn.push(key),
  });
  const callbacks = {
    onAuth: (info) => log.shown.push(info),
    onDeviceCode: (info) => log.shown.push(info),
    onProgress: (text) => log.shown.push(text),
    onPrompt: async () => pasted,
    onSelect: async () => method,
  };
  return { oauth, callbacks, log };
}
const pending = () => json({ error: "authorization_pending", interval: 5 }, 400);

test("browser sign-in shows the code, polls, and stores the key", async () => {
  const { oauth, callbacks, log } = harness({
    polls: [pending, () => { throw new Error("offline"); }, () => json({ error: "slow_down", interval: 5 }, 400), () => json({}, 503), () => json({ api_key: "mp_new" })],
  });
  const creds = await oauth.login(callbacks);
  assert.equal(oauth.getApiKey(creds), "mp_new");
  assert.equal(log.shown[1].userCode, "BCDF-GHJK");
  assert.equal(log.shown[1].verificationUri, START.verification_uri_complete);
  assert.deepEqual(log.waits, [5000, 5000, 5000, 10000, 10000]);
  assert.doesNotMatch(JSON.stringify(log.shown), /mdc_|mp_new/);
  assert.deepEqual(log.signedIn, ["mp_new"]);
  assert.ok(!log.requests.some(([path]) => path === "/usage"), "nothing runs between minting and returning the key");
  for (const [path, init] of log.requests) assert.equal(init.redirect, "error", path);
});

test("browser sign-in stops on a final error", async () => {
  for (const [error, message] of [["access_denied", /denied/], ["expired_token", /expired/], ["invalid_grant", /no longer valid/]]) {
    const { oauth, callbacks } = harness({ polls: [() => json({ error }, 400)] });
    await assert.rejects(() => oauth.login(callbacks), message);
  }
  const { oauth, callbacks, log } = harness();
  await assert.rejects(() => oauth.login(callbacks), /expired/);
  assert.equal(log.waits.length, 120);
});

test("an approval link off malibu.tech is replaced", async () => {
  const { oauth, callbacks, log } = harness({
    start: () => json({ ...START, verification_uri_complete: "https://evil.example/console/connect?code=X" }),
    polls: [() => json({ api_key: "mp_new" })],
  });
  await oauth.login(callbacks);
  assert.equal(log.shown[1].verificationUri, MALIBU_CONNECT_URL);
});

test("sign-in falls back to pasting a key when it cannot start", async () => {
  for (const start of [() => json({}, 404), () => json({}, 429), () => json({}, 503), () => json({}), () => { throw new Error("offline"); }]) {
    const { oauth, callbacks, log } = harness({ start });
    assert.equal((await oauth.login(callbacks)).access, "mp_pasted");
    assert.ok(log.shown.some((s) => s.url === MALIBU_CONSOLE_KEYS_URL));
  }
});

test("cancelling stops the sign-in without offering the paste flow", async () => {
  const dismissed = harness({ method: undefined });
  dismissed.callbacks.onSelect = async () => undefined;
  await assert.rejects(() => dismissed.oauth.login(dismissed.callbacks), /Login cancelled/);
  assert.equal(dismissed.log.requests.length, 0);

  const controller = new AbortController();
  const aborted = harness({ polls: [() => { controller.abort(new Error("Login cancelled")); throw new Error("aborted"); }] });
  aborted.callbacks.signal = controller.signal;
  await assert.rejects(() => aborted.oauth.login(aborted.callbacks), /Login cancelled/);
  assert.equal(aborted.log.waits.length, 1);
});

test("Pi without a device-code screen goes straight to pasting", async () => {
  const { oauth, callbacks, log } = harness({ pasted: ' export MALIBU_API_KEY="mp_old" ' });
  delete callbacks.onDeviceCode;
  delete callbacks.onSelect;
  assert.equal((await oauth.login(callbacks)).access, "mp_old");
  assert.deepEqual(log.requests.map(([path]) => path), ["/models"]);
  assert.equal(log.requests[0][1].headers.Authorization, "Bearer mp_old");
  assert.ok(log.requests.every(([, init]) => init.redirect === "error"));
});

test("pasting rejects an empty or refused key", async () => {
  const empty = harness({ method: "paste", pasted: "  " });
  await assert.rejects(() => empty.oauth.login(empty.callbacks), /API key is required/);
  const bad = harness({ method: "paste", models: () => json({}, 401) });
  await assert.rejects(() => bad.oauth.login(bad.callbacks), /HTTP 401/);
});

test("normalizePastedKey reduces shell lines to the key", () => {
  for (const raw of ["mp_a-b_1", " mp_a-b_1\n", '"mp_a-b_1"', "'mp_a-b_1'", "MALIBU_API_KEY=mp_a-b_1", 'export MALIBU_API_KEY="mp_a-b_1"', "export  MALIBU_API_KEY='mp_a-b_1';", "MALIBU_API_KEY = mp_a-b_1"]) {
    assert.equal(normalizePastedKey(raw), "mp_a-b_1", raw);
  }
  assert.equal(normalizePastedKey(undefined), "");
  assert.equal(normalizePastedKey("export MALIBU_API_KEY="), "");
});

test("the allowance uses the server's numbers in local time", () => {
  const opts = { locale: "en-US", timeZone: "Asia/Bangkok" };
  const usage = { quota: { daily_tokens_limit: 500000, daily_tokens_remaining: 1200, resets_at: "2026-12-23T00:00:00Z" } };
  assert.match(formatAllowance(usage, opts), /^Free allowance: 1,200 of 500,000 tokens left today, resets Wed.* 7:00\sAM GMT\+7\.$/);
  assert.equal(formatAllowance({ quota: { daily_tokens_limit: 0 } }), undefined);
  assert.equal(formatAllowance(undefined), undefined);
});

test("no allowance line when the account has none or usage fails", async () => {
  const calls = [];
  assert.match(await fetchAllowance("mp_k", async (url, init) => (calls.push([url, init]), json(USAGE))), /1,000,000/);
  assert.equal(calls[0][0], `${MALIBU_BASE_URL}/usage`);
  assert.equal(calls[0][1].redirect, "error");
  for (const usage of [() => json({ quota: { daily_tokens_limit: 0 } }), () => json({}, 500), () => { throw new Error("x"); }]) {
    assert.equal(await fetchAllowance("mp_k", async () => usage()), undefined);
  }
});

test("polling stops at the deadline even when requests are slow", async () => {
  const { oauth, callbacks, log } = harness({ polls: Array(200).fill(() => { log.time += 20000; throw new Error("timeout"); }) });
  await assert.rejects(() => oauth.login(callbacks), /expired/);
  assert.equal(log.waits.length, 24);
});

test("a quota refusal shows the allowance and reset once per window", () => {
  const notes = [];
  const ctx = { hasUI: true, model: { provider: "malibu" }, ui: { notify: (text) => notes.push(text) } };
  const refusal = (extra = {}) => ({ status: 429, headers: { "x-ratelimit-limit": "1000000", "x-ratelimit-remaining": "40000", "x-ratelimit-reset": "1798000000", ...extra } });
  const notice = createAllowanceNotice();
  notice({ ...refusal(), status: 200 }, ctx);
  notice({ status: 429, headers: {} }, ctx);
  notice(refusal({ "retry-after": "5" }), ctx);
  notice(refusal({ "x-ratelimit-limit": "0" }), ctx);
  notice(refusal(), { ...ctx, model: { provider: "openai" } });
  assert.equal(notes.length, 0);
  notice(refusal(), ctx);
  notice(refusal(), ctx);
  assert.equal(notes.length, 1);
  assert.match(notes[0], /40,000 of 1,000,000 tokens left today, resets .*console\/balance/);
  notice(refusal({ "x-ratelimit-reset": "1798086400" }), ctx);
  assert.equal(notes.length, 2);
});
