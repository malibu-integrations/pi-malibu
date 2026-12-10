import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  buildModelsFromLive,
  buildProviderConfig,
  createMalibuOAuth,
  FEATURED_MODELS,
  isMalibuTeeModel,
  isTeeModelId,
  MALIBU_BASE_URL,
  MALIBU_CONSOLE_KEYS_URL,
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

test("OAuth login validates API key against /v1/models and returns credentials", async () => {
  const calls = [];
  const oauth = createMalibuOAuth(async (url, init) => {
    calls.push({ url, auth: init.headers.Authorization });
    return new Response(JSON.stringify({ data: [] }), { status: 200 });
  });
  let authInfo;
  const creds = await oauth.login({
    onAuth(info) {
      authInfo = info;
    },
    async onPrompt() {
      return "  mp_test_valid_key  ";
    },
    onProgress() {},
  });
  assert.equal(authInfo.url, MALIBU_CONSOLE_KEYS_URL);
  assert.deepEqual(calls, [{ url: `${MALIBU_BASE_URL}/models`, auth: "Bearer mp_test_valid_key" }]);
  assert.equal(oauth.getApiKey(creds), "mp_test_valid_key");
  assert.ok(creds.expires > Date.now());
});

test("OAuth login rejects empty or unauthorized API keys", async () => {
  const oauth = createMalibuOAuth(async () => new Response("Unauthorized", { status: 401 }));
  await assert.rejects(
    () => oauth.login({ onAuth() {}, async onPrompt() { return "   "; } }),
    /API key is required/
  );
  await assert.rejects(
    () => oauth.login({ onAuth() {}, async onPrompt() { return "mp_bad"; } }),
    /HTTP 401/
  );
});

test("TEE footer indicator sets badge on Malibu TEE models and clears otherwise", () => {
  assert.equal(isTeeModelId("deepseek/deepseek-v4.1-flash-uncensored-tee"), true);
  assert.equal(isTeeModelId("deepseek/deepseek-v4.1-flash-uncensored"), false);
  assert.equal(
    isMalibuTeeModel({ provider: "malibu", id: "deepseek/deepseek-v4.1-flash-uncensored-tee" }),
    true
  );
  assert.equal(
    isMalibuTeeModel({ provider: "openai", id: "deepseek/deepseek-v4.1-flash-uncensored-tee" }),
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

  updateTeeStatus({ provider: "malibu", id: "deepseek/deepseek-v4.1-flash-uncensored-tee" }, ctx);
  updateTeeStatus({ provider: "malibu", id: "deepseek/deepseek-v4.1-flash" }, ctx);
  updateTeeStatus({ provider: "malibu", id: "deepseek/deepseek-v4.1-flash-uncensored-tee" }, { hasUI: false, ui: ctx.ui });

  assert.deepEqual(updates, [
    [MALIBU_TEE_STATUS_KEY, `[success]${MALIBU_TEE_BADGE_TEXT}`],
    [MALIBU_TEE_STATUS_KEY, undefined],
  ]);
});
