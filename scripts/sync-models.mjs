import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildProviderConfig, fetchLiveModels } from "../src/catalog.mjs";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const models = await fetchLiveModels(8000);
const output = {
  $schema: "https://pi.dev/schemas/models.schema.json",
  providers: {
    malibu: buildProviderConfig(models),
  },
};

const outPath = join(rootDir, "models.json");
writeFileSync(outPath, `${JSON.stringify(output, null, 2)}\n`, "utf8");
console.log(`Wrote ${models.length} Malibu models to ${outPath}`);
