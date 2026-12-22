import { MALIBU_BASE_URL } from "./config.mjs";
import { createMalibuOAuth } from "./login.mjs";

export { MALIBU_BASE_URL };

export const MALIBU_COMPAT = {
  supportsStore: false,
  supportsDeveloperRole: false,
  supportsReasoningEffort: true,
  supportsUsageInStreaming: true,
  maxTokensField: "max_tokens",
  thinkingFormat: "openai",
  requiresReasoningContentOnAssistantMessages: true,
};

// Bundled snapshot of the live catalog: display names, order, and the offline
// fallback. IDs match GET /v1/models, except GLM 5.3 Flash Uncensored, which
// keeps the alias earlier versions registered so a saved default still resolves.
export const FEATURED_MODELS = [
  {
    id: "zai-org/glm-5.3-flash-uncensored",
    name: "GLM 5.3 Flash Uncensored",
    reasoning: true,
    thinkingLevelMap: { off: "none", minimal: "low", low: "low", medium: "medium", high: "high", xhigh: "max" },
    input: ["text"],
    cost: { input: 0.096, output: 0.32, cacheRead: 0.024, cacheWrite: 0 },
    contextWindow: 200000,
    maxTokens: 65536,
  },
  {
    id: "deepseek-v4.1-flash",
    name: "DeepSeek V4.1 Flash",
    reasoning: true,
    thinkingLevelMap: { off: "none", minimal: "low", low: "low", high: "high", xhigh: "max" },
    input: ["text", "image"],
    cost: { input: 0.042, output: 0.175, cacheRead: 0.0025, cacheWrite: 0 },
    contextWindow: 1048576,
    maxTokens: 131072,
  },
  {
    id: "deepseek-v4.1-flash-uncensored",
    name: "DeepSeek V4.1 Flash Uncensored",
    reasoning: true,
    thinkingLevelMap: { minimal: "low", low: "low", medium: "medium", high: "high" },
    input: ["text", "image"],
    cost: { input: 0.15, output: 0.56, cacheRead: 0.03, cacheWrite: 0 },
    contextWindow: 1048576,
    maxTokens: 131072,
  },
  {
    id: "deepseek-v4.1-flash-1214-uncensored-tee",
    name: "DeepSeek V4.1 Flash 1214 Uncensored TEE",
    reasoning: true,
    thinkingLevelMap: { minimal: "low", low: "low", medium: "medium", high: "high" },
    input: ["text", "image"],
    cost: { input: 0.58, output: 1.79, cacheRead: 0.082, cacheWrite: 0 },
    contextWindow: 1048576,
    maxTokens: 131072,
  },
  {
    id: "gemini-4-neon",
    name: "Gemini 4 Neon",
    reasoning: true,
    thinkingLevelMap: { minimal: "low", low: "low", medium: "medium", high: "high" },
    input: ["text", "image"],
    cost: { input: 1.86, output: 9.3, cacheRead: 0.095, cacheWrite: 0 },
    contextWindow: 1000000,
    maxTokens: 65536,
  },
  {
    id: "claude-opus-5.5",
    name: "Claude Opus 5.5",
    reasoning: true,
    thinkingLevelMap: { minimal: "low", low: "low", medium: "medium", high: "high" },
    input: ["text", "image"],
    cost: { input: 2.64, output: 13.2, cacheRead: 0.14, cacheWrite: 0 },
    contextWindow: 200000,
    maxTokens: 64000,
  },
  {
    id: "claude-sonnet-5.5",
    name: "Claude Sonnet 5.5",
    reasoning: true,
    thinkingLevelMap: { minimal: "low", low: "low", medium: "medium", high: "high" },
    input: ["text", "image"],
    cost: { input: 1.59, output: 7.97, cacheRead: 0.08, cacheWrite: 0 },
    contextWindow: 200000,
    maxTokens: 64000,
  },
  {
    id: "claude-fable-5.2",
    name: "Claude Fable 5.2",
    reasoning: true,
    thinkingLevelMap: { minimal: "low", low: "low", medium: "medium", high: "high" },
    input: ["text", "image"],
    cost: { input: 6.35, output: 31.75, cacheRead: 0.16, cacheWrite: 0 },
    contextWindow: 200000,
    maxTokens: 64000,
  },
  {
    id: "gpt-6.2-astra",
    name: "GPT-6.2 Astra",
    reasoning: true,
    thinkingLevelMap: { off: "none", minimal: "low", low: "low", medium: "medium", high: "high", xhigh: "xhigh" },
    input: ["text", "image"],
    cost: { input: 3.89, output: 19.49, cacheRead: 0.29, cacheWrite: 0 },
    contextWindow: 400000,
    maxTokens: 128000,
  },
  {
    id: "kimi-k3.1-pro-uncensored",
    name: "Kimi K3.1 Pro Uncensored",
    reasoning: true,
    thinkingLevelMap: { minimal: "low", low: "low", high: "high", xhigh: "max" },
    input: ["text", "image"],
    cost: { input: 1.74, output: 3.48, cacheRead: 0.22, cacheWrite: 0 },
    contextWindow: 1048576,
    maxTokens: 131072,
  },
  {
    id: "glm-5.3-uncensored",
    name: "GLM 5.3 Uncensored",
    reasoning: true,
    thinkingLevelMap: { minimal: "low", low: "low", medium: "medium", high: "high" },
    input: ["text"],
    cost: { input: 1.29, output: 2.69, cacheRead: 0.2, cacheWrite: 0 },
    contextWindow: 1048576,
    maxTokens: 131072,
  },
  {
    id: "qwen-4-35b-uncensored",
    name: "Qwen 4 35B A3B Uncensored",
    reasoning: true,
    thinkingLevelMap: { off: "none", minimal: "low", low: "low", high: "high", xhigh: "xhigh" },
    input: ["text", "image"],
    cost: { input: 0.12, output: 0.72, cacheRead: 0.03, cacheWrite: 0 },
    contextWindow: 1048576,
    maxTokens: 131072,
  },
];

const FEATURED_BY_ID = new Map(FEATURED_MODELS.map((m) => [m.id, m]));

function mapEfforts(efforts) {
  if (!Array.isArray(efforts) || efforts.length === 0) return undefined;
  const set = new Set(efforts);
  const map = {};
  if (set.has("none")) map.off = "none";
  if (set.has("low")) {
    map.minimal = "low";
    map.low = "low";
  }
  if (set.has("medium")) map.medium = "medium";
  if (set.has("high")) map.high = "high";
  if (set.has("xhigh")) map.xhigh = "xhigh";
  else if (set.has("max")) map.xhigh = "max";
  return Object.keys(map).length > 0 ? map : undefined;
}

// The preset for a live entry, matched by ID or by any alias.
function presetFor(entry) {
  for (const key of [entry.id, ...(Array.isArray(entry.aliases) ? entry.aliases : [])]) {
    const preset = FEATURED_BY_ID.get(key);
    if (preset) return preset;
  }
  return undefined;
}

function lookupRate(rateRows, modelId, entry) {
  const candidates = [modelId, entry.id, ...(entry.aliases ?? [])];
  for (const key of candidates) {
    if (rateRows[key]) return rateRows[key];
    const bare = key.includes("/") ? key.split("/").slice(1).join("/") : key;
    if (rateRows[bare]) return rateRows[bare];
  }
  return null;
}

export function buildModelsFromLive(modelsPayload, rateCardPayload = {}) {
  const rows = Array.isArray(modelsPayload?.data) ? modelsPayload.data : [];
  const rateRows = rateCardPayload?.rows ?? {};
  const byId = new Map();

  for (const entry of rows) {
    if (!entry?.id || entry.available === false) continue;
    const caps = entry.capabilities ?? {};
    if (caps.tools !== true) continue; // image and video models report no tools

    const preset = presetFor(entry);
    const id = preset?.id ?? entry.id;
    if (byId.has(id)) continue;

    const rate = lookupRate(rateRows, id, entry);
    const inputRate = rate ? rate.prompt_rate_per_mtok / 1e6 : preset?.cost.input ?? 0;
    const outputRate = rate ? rate.completion_rate_per_mtok / 1e6 : preset?.cost.output ?? 0;
    const cacheReadRate = rate ? rate.prompt_cache_hit_rate_per_mtok / 1e6 : preset?.cost.cacheRead ?? 0;

    const reasoning = Boolean(caps.reasoning);
    const thinkingLevelMap = reasoning ? mapEfforts(caps.supported_reasoning_efforts) ?? preset?.thinkingLevelMap : undefined;

    byId.set(id, {
      id,
      name: preset?.name ?? id,
      reasoning,
      ...(thinkingLevelMap ? { thinkingLevelMap } : {}),
      input: caps.vision ? ["text", "image"] : ["text"],
      cost: {
        input: inputRate,
        output: outputRate,
        cacheRead: cacheReadRate,
        cacheWrite: 0,
      },
      contextWindow: caps.context_length ?? entry.context_length ?? preset?.contextWindow ?? 131072,
      maxTokens: caps.max_output_tokens ?? preset?.maxTokens ?? 16384,
    });
  }

  const ordered = [];
  for (const preset of FEATURED_MODELS) {
    if (byId.has(preset.id)) {
      ordered.push(byId.get(preset.id));
      byId.delete(preset.id);
    }
  }
  for (const rest of byId.values()) {
    ordered.push(rest);
  }
  return ordered;
}

// Routed models are priced in the merged rate-card view (signed rows plus
// routed rows). Read it first and fall back to the plain signed card; resolve
// to {} when neither answers with rows.
export async function fetchRateCard(fetchImpl = fetch, init = undefined) {
  for (const path of ["/rate-card?include_routed=1", "/rate-card"]) {
    try {
      const res = await fetchImpl(`${MALIBU_BASE_URL}${path}`, init);
      if (!res.ok) continue;
      const json = await res.json();
      if (json && json.rows && typeof json.rows === "object") return json;
    } catch {
      // try the next source
    }
  }
  return {};
}

export async function fetchLiveModels(timeoutMs = 4000, fetchImpl = fetch, externalSignal = undefined) {
  try {
    const timeoutSignal = AbortSignal.timeout(timeoutMs);
    const signal = externalSignal ? AbortSignal.any([timeoutSignal, externalSignal]) : timeoutSignal;
    const [modelsRes, rateJson] = await Promise.all([
      fetchImpl(`${MALIBU_BASE_URL}/models`, { signal }),
      fetchRateCard(fetchImpl, { signal }),
    ]);
    if (!modelsRes.ok) return FEATURED_MODELS;
    const modelsJson = await modelsRes.json();
    const parsed = buildModelsFromLive(modelsJson, rateJson);
    return parsed.length > 0 ? parsed : FEATURED_MODELS;
  } catch {
    return FEATURED_MODELS;
  }
}

export const MALIBU_TEE_STATUS_KEY = "malibu-tee";
export const MALIBU_TEE_BADGE_TEXT = "TEE: Intel TDX";

export function isTeeModelId(modelId) {
  return typeof modelId === "string" && /(?:^|[-_/])tee$/i.test(modelId.trim());
}

export function isMalibuTeeModel(model) {
  return Boolean(model && model.provider === "malibu" && isTeeModelId(model.id));
}

export function updateTeeStatus(model, ctx) {
  if (!ctx?.hasUI || typeof ctx.ui?.setStatus !== "function") return;
  if (isMalibuTeeModel(model)) {
    const label =
      typeof ctx.ui.theme?.fg === "function"
        ? ctx.ui.theme.fg("success", MALIBU_TEE_BADGE_TEXT)
        : MALIBU_TEE_BADGE_TEXT;
    ctx.ui.setStatus(MALIBU_TEE_STATUS_KEY, label);
  } else {
    ctx.ui.setStatus(MALIBU_TEE_STATUS_KEY, undefined);
  }
}

export function buildProviderConfig(models = FEATURED_MODELS, options = {}) {
  const fetchImpl = options.fetchImpl ?? fetch;
  return {
    name: "Malibu",
    baseUrl: MALIBU_BASE_URL,
    apiKey: "$MALIBU_API_KEY",
    api: "openai-completions",
    authHeader: true,
    compat: MALIBU_COMPAT,
    models,
    oauth: createMalibuOAuth(fetchImpl, { onSignedIn: options.onSignedIn }),
    refreshModels: async (context) => fetchLiveModels(5000, fetchImpl, context?.signal),
  };
}
