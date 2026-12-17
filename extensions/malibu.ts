import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { buildProviderConfig, fetchLiveModels, updateTeeStatus } from "../src/catalog.mjs";
import { registerMalibuProofCommand } from "../src/proof.mjs";

export default async function registerMalibu(pi: ExtensionAPI) {
  const models = await fetchLiveModels();
  pi.registerProvider("malibu", buildProviderConfig(models));
  registerMalibuProofCommand(pi);

  pi.on("session_start", (_event, ctx) => {
    updateTeeStatus(ctx.model, ctx);
  });

  pi.on("model_select", (event, ctx) => {
    updateTeeStatus(event.model ?? ctx.model, ctx);
  });
}
