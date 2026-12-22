import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  buildModelsFromLive,
  buildProviderConfig,
  FEATURED_MODELS,
  isMalibuTeeModel,
  isTeeModelId,
  MALIBU_BASE_URL,
  MALIBU_TEE_BADGE_TEXT,
  MALIBU_TEE_STATUS_KEY,
  updateTeeStatus,
} from "../src/catalog.mjs";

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

test("buildProviderConfig includes OAuth /login malibu and refreshModels", () => {
  const cfg = buildProviderConfig();
  assert.equal(cfg.compat.thinkingFormat, "openai");
  assert.equal(cfg.compat.requiresReasoningContentOnAssistantMessages, true);
  assert.equal(typeof cfg.oauth.login, "function");
  assert.equal(typeof cfg.oauth.getApiKey, "function");
  assert.equal(typeof cfg.refreshModels, "function");
});

test("live entries match featured presets by alias and use the live ID", () => {
  const entry = (id, aliases) => ({ id, aliases, available: true, capabilities: { tools: true } });
  const models = buildModelsFromLive({
    data: [
      entry("new-model", []),
      { id: "image-model", available: true, capabilities: {} },
      entry("claude-opus-5.5", ["anthropic/claude-opus-5.5"]),
      entry("glm-5.3-flash-uncensored", ["zai-org/glm-5.3-flash-uncensored"]),
      entry("renamed-flash", ["deepseek-v4.1-flash"]),
    ],
  });
  assert.deepEqual(
    models.map((m) => [m.id, m.name]),
    [
      ["zai-org/glm-5.3-flash-uncensored", "GLM 5.3 Flash Uncensored"],
      ["deepseek-v4.1-flash", "DeepSeek V4.1 Flash"],
      ["claude-opus-5.5", "Claude Opus 5.5"],
      ["new-model", "new-model"],
    ]
  );
});

test("README, models.json and presets name the same models", () => {
  const listed = new Set(JSON.parse(readFileSync(join(rootDir, "models.json"), "utf8")).providers.malibu.models.map((m) => m.id));
  for (const m of FEATURED_MODELS) assert.ok(listed.has(m.id), `models.json lists ${m.id}`);
  const readme = readFileSync(join(rootDir, "README.md"), "utf8");
  for (const [, id] of readme.matchAll(/`malibu\/([^`\s]+)`|--model malibu\/(\S+)/g)) if (id) assert.ok(listed.has(id), `README model ${id}`);
});

test("TEE footer indicator sets badge on Malibu TEE models and clears otherwise", () => {
  assert.equal(isTeeModelId("deepseek-v4.1-flash-1214-uncensored-tee"), true);
  assert.equal(isTeeModelId("deepseek-v4.1-flash-uncensored"), false);
  assert.equal(
    isMalibuTeeModel({ provider: "malibu", id: "deepseek-v4.1-flash-1214-uncensored-tee" }),
    true
  );
  assert.equal(
    isMalibuTeeModel({ provider: "openai", id: "deepseek-v4.1-flash-1214-uncensored-tee" }),
    false
  );

  const updates = [];
  const ctx = {
    hasUI: true,
    ui: {
      theme: { fg: (color, text) => `[${color}]${text}` },
      setStatus: (key, value) => updates.push([key, value]),
    },
  };

  updateTeeStatus({ provider: "malibu", id: "deepseek-v4.1-flash-1214-uncensored-tee" }, ctx);
  updateTeeStatus({ provider: "malibu", id: "deepseek-v4.1-flash" }, ctx);
  updateTeeStatus({ provider: "malibu", id: "deepseek-v4.1-flash-1214-uncensored-tee" }, { hasUI: false, ui: ctx.ui });

  assert.deepEqual(updates, [
    [MALIBU_TEE_STATUS_KEY, `[success]${MALIBU_TEE_BADGE_TEXT}`],
    [MALIBU_TEE_STATUS_KEY, undefined],
  ]);
});
