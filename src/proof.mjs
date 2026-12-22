// /malibu-proof: verify the live Malibu Intel TDX attestation from inside pi
// and show the same proof card as `npx @malibu-ai/sdk verify`
// (malibu-core#165). Verification and rendering come from @malibu-ai/sdk;
// this module only finds the API key and shows the result.

export const MALIBU_PROOF_COMMAND = "malibu-proof";
export const MALIBU_PROOF_DESCRIPTION =
  "Verify Malibu's live Intel TDX attestation (DCAP quote, event log, compose hash) and show your balance, latest completed request and its receipt status";

async function loadSdk() {
  return import("@malibu-ai/sdk");
}

// resolveMalibuApiKey returns the key pi stored for the malibu provider
// (/login malibu), else MALIBU_API_KEY. It never logs the key.
export async function resolveMalibuApiKey(ctx, env = process.env) {
  try {
    const stored = await ctx?.modelRegistry?.getApiKeyForProvider?.("malibu");
    if (typeof stored === "string" && stored.trim() !== "") return stored.trim();
  } catch {
    // Fall through to the environment.
  }
  const fromEnv = typeof env?.MALIBU_API_KEY === "string" ? env.MALIBU_API_KEY.trim() : "";
  return fromEnv || undefined;
}

// runMalibuProof verifies, renders and shows the card. Pass "--json" for the
// raw report. Options inject the SDK and output for tests.
export async function runMalibuProof(args, ctx, options = {}) {
  const sdk = options.sdk ?? (await loadSdk());
  const write = options.write ?? ((text) => process.stdout.write(text.endsWith("\n") ? text : `${text}\n`));
  const wantJson = String(args ?? "")
    .trim()
    .split(/\s+/)
    .includes("--json");
  const show = (text, level) => {
    if (ctx?.hasUI && typeof ctx.ui?.notify === "function") {
      ctx.ui.notify(text, level);
    } else {
      write(text);
    }
  };

  let report;
  try {
    report = await sdk.verifyMalibuProof({
      apiKey: await resolveMalibuApiKey(ctx, options.env),
      timeoutMs: options.timeoutMs ?? 20000,
      ...(options.fetch ? { fetch: options.fetch } : {}),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    show(`Malibu proof failed: ${message}`, "error");
    return null;
  }

  const text = wantJson ? JSON.stringify(report, null, 2) : sdk.renderProofCard(report, { color: false });
  show(text, report.valid ? "info" : "warning");
  return report;
}

export function registerMalibuProofCommand(pi, options = {}) {
  pi.registerCommand(MALIBU_PROOF_COMMAND, {
    description: MALIBU_PROOF_DESCRIPTION,
    getArgumentCompletions: (prefix) =>
      "--json".startsWith(String(prefix ?? "").trim()) ? [{ value: "--json", label: "--json" }] : null,
    handler: async (args, ctx) => {
      await runMalibuProof(args, ctx, options);
    },
  });
}
