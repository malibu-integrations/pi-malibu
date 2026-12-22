import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { buildProviderConfig, FEATURED_MODELS, fetchLiveModels, updateTeeStatus } from "../src/catalog.mjs";
import { createAllowanceNotice, fetchAllowance } from "../src/login.mjs";
import { registerMalibuProofCommand } from "../src/proof.mjs";

export default async function registerMalibu(pi: ExtensionAPI) {
  let latest: ExtensionContext | undefined;
  const models = await fetchLiveModels();

  // Pi has no default model for extension providers, so a first login would
  // leave nothing selected. Never replaces a model that is already in use.
  async function finishSignIn(apiKey: string) {
    const ctx = latest;
    if (!ctx?.hasUI) return;
    const notes: string[] = [];
    // Pi's placeholder when nothing is selected has the provider "unknown".
    if (!ctx.model || ctx.model.provider === "unknown") {
      const first = ctx.modelRegistry.find("malibu", FEATURED_MODELS[0].id);
      if (first && (await pi.setModel(first))) notes.push(`Using ${first.name}. Run /model to change it.`);
    }
    const allowance = await fetchAllowance(apiKey);
    if (allowance) notes.push(allowance);
    if (notes.length > 0) ctx.ui.notify(notes.join(" "), "info");
  }

  pi.registerProvider(
    "malibu",
    buildProviderConfig(models, {
      // Pi stores the credential and prints its own result after login
      // returns; wait for both.
      onSignedIn: (apiKey: string) => {
        setTimeout(() => void finishSignIn(apiKey).catch(() => {}), 1000).unref();
      },
    }),
  );
  registerMalibuProofCommand(pi);

  pi.on("session_start", (_event, ctx) => {
    latest = ctx;
    updateTeeStatus(ctx.model, ctx);
  });

  pi.on("model_select", (event, ctx) => {
    updateTeeStatus(event.model ?? ctx.model, ctx);
  });

  const noticeAllowance = createAllowanceNotice();
  pi.on("after_provider_response", (event, ctx) => noticeAllowance(event, ctx));
}
