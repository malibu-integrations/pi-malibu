import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { buildProviderConfig, fetchLiveModels } from "../src/catalog.mjs";

export default async function registerMalibu(pi: ExtensionAPI) {
  const models = await fetchLiveModels();
  pi.registerProvider("malibu", buildProviderConfig(models));
}
