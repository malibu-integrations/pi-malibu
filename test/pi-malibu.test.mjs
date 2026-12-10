import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { buildModelsFromLive, buildProviderConfig, FEATURED_MODELS, MALIBU_BASE_URL } from "../src/catalog.mjs";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");

test("models.json matches Pi models schema requirements", () => {
  const config = JSON.parse(readFileSync(join(rootDir, "models.json"), "utf8"));
  assert.equal(config.$schema, "https://pi.dev/schemas/models.schema.json");
  const malibu = config.providers.malibu;
  assert.equal(malibu.baseUrl, MALIBU_BASE_URL);
  assert.equal(malibu.api, "openai-completions");
  assert.equal(malibu.apiKey, "$MALIBU_API_KEY");
  assert.equal(malibu.authHeader, true);
  assert.ok(malibu.models.length >= FEATURED_MODELS.length);
  for (const model of malibu.models) {
    assert.ok(model.id && model.name);
    assert.ok(model.contextWindow > 0 && model.maxTokens > 0);
    assert.equal(typeof model.cost.input, "number");
    assert.equal(typeof model.cost.output, "number");
  }
});

test("buildModelsFromLive maps aliases and filters unavailable or non-tool models", () => {
  const models = buildModelsFromLive(
    {
      data: [
        { id: "unavailable/m", available: false, capabilities: { tools: true, context_length: 8192 } },
        { id: "no-tools/m", available: true, capabilities: { tools: false, context_length: 8192 } },
        {
          id: "Solstice-AI/GLM-5.3-Flash-UNCENSORED-mlx-oQ4e-DFlash2",
          aliases: ["zai-org/glm-5.3-flash-uncensored"],
          available: true,
          capabilities: {
            tools: true,
            vision: false,
            reasoning: true,
            context_length: 200000,
            max_output_tokens: 65536,
            supported_reasoning_efforts: ["none", "low", "medium", "high", "max"],
          },
        },
      ],
    },
    {
      rows: {
        "zai-org/glm-5.3-flash-uncensored": {
          prompt_rate_per_mtok: 96000,
          completion_rate_per_mtok: 320000,
          prompt_cache_hit_rate_per_mtok: 24000,
        },
      },
    }
  );
  assert.equal(models.length, 1);
  assert.equal(models[0].id, "zai-org/glm-5.3-flash-uncensored");
  assert.equal(models[0].cost.input, 0.096);
  assert.equal(models[0].thinkingLevelMap.off, "none");
  assert.equal(models[0].thinkingLevelMap.xhigh, "max");
});

test("buildProviderConfig returns valid extension payload", () => {
  const cfg = buildProviderConfig();
  assert.equal(cfg.compat.thinkingFormat, "openai");
  assert.equal(cfg.compat.requiresReasoningContentOnAssistantMessages, true);
});
