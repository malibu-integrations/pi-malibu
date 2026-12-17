import assert from "node:assert/strict";
import test from "node:test";
import {
  MALIBU_PROOF_COMMAND,
  registerMalibuProofCommand,
  resolveMalibuApiKey,
  runMalibuProof,
} from "../src/proof.mjs";

const validReport = { valid: true, reasons: [] };

function fakeSdk(report = validReport, calls = []) {
  return {
    async verifyMalibuProof(opts) {
      calls.push(opts);
      return report;
    },
    renderProofCard(r, opts) {
      assert.equal(opts.color, false);
      return `CARD valid=${r.valid}`;
    },
  };
}

test("resolveMalibuApiKey prefers the stored pi credential, then MALIBU_API_KEY", async () => {
  const ctx = { modelRegistry: { getApiKeyForProvider: async (p) => (p === "malibu" ? " mp_stored " : undefined) } };
  assert.equal(await resolveMalibuApiKey(ctx, { MALIBU_API_KEY: "mp_env" }), "mp_stored");
  assert.equal(await resolveMalibuApiKey({}, { MALIBU_API_KEY: " mp_env " }), "mp_env");
  const throwing = { modelRegistry: { getApiKeyForProvider: async () => { throw new Error("x"); } } };
  assert.equal(await resolveMalibuApiKey(throwing, { MALIBU_API_KEY: "mp_env" }), "mp_env");
  assert.equal(await resolveMalibuApiKey({}, {}), undefined);
});

test("runMalibuProof passes the key to the SDK and shows the card via notify", async () => {
  const calls = [];
  const shown = [];
  const ctx = { hasUI: true, ui: { notify: (text, level) => shown.push([text, level]) } };
  const report = await runMalibuProof("", ctx, { sdk: fakeSdk(validReport, calls), env: { MALIBU_API_KEY: "mp_k" } });
  assert.equal(report, validReport);
  assert.equal(calls[0].apiKey, "mp_k");
  assert.deepEqual(shown, [["CARD valid=true", "info"]]);
  assert.ok(!shown[0][0].includes("mp_k"));
});

test("runMalibuProof warns on an invalid report and supports --json without UI", async () => {
  const out = [];
  const bad = { valid: false, reasons: ["quote signature invalid"] };
  await runMalibuProof("--json", { hasUI: false }, { sdk: fakeSdk(bad), env: {}, write: (t) => out.push(t) });
  assert.deepEqual(JSON.parse(out[0]), bad);
  const shown = [];
  await runMalibuProof("", { hasUI: true, ui: { notify: (t, l) => shown.push(l) } }, { sdk: fakeSdk(bad), env: {} });
  assert.deepEqual(shown, ["warning"]);
});

test("runMalibuProof reports SDK errors without throwing", async () => {
  const shown = [];
  const sdk = { async verifyMalibuProof() { throw new Error("network down"); }, renderProofCard() { throw new Error("unused"); } };
  const report = await runMalibuProof("", { hasUI: true, ui: { notify: (t, l) => shown.push([t, l]) } }, { sdk, env: {} });
  assert.equal(report, null);
  assert.deepEqual(shown, [["Malibu proof failed: network down", "error"]]);
});

test("registerMalibuProofCommand registers /malibu-proof with --json completion", async () => {
  const registered = {};
  registerMalibuProofCommand({ registerCommand: (name, opts) => (registered[name] = opts) }, { sdk: fakeSdk(), env: {}, write: () => {} });
  const cmd = registered[MALIBU_PROOF_COMMAND];
  assert.ok(cmd && cmd.description.includes("Intel TDX"));
  assert.deepEqual(cmd.getArgumentCompletions("--j"), [{ value: "--json", label: "--json" }]);
  assert.equal(cmd.getArgumentCompletions("x"), null);
  await cmd.handler("", { hasUI: false });
});
