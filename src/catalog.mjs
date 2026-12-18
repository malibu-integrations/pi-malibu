export const MALIBU_BASE_URL = "https://api.malibu.tech/v1";

export const MALIBU_COMPAT = {
  supportsStore: false,
  supportsDeveloperRole: false,
  supportsReasoningEffort: true,
  supportsUsageInStreaming: true,
  maxTokensField: "max_tokens",
  thinkingFormat: "openai",
  requiresReasoningContentOnAssistantMessages: true,
};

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
    id: "deepseek/deepseek-v4.1-flash",
    name: "DeepSeek V4.1 Flash",
    reasoning: true,
    thinkingLevelMap: { minimal: "low", low: "low", medium: "medium", high: "high" },
    input: ["text", "image"],
    cost: { input: 0.02, output: 0.12, cacheRead: 0.004, cacheWrite: 0 },
    contextWindow: 1048576,
    maxTokens: 131072,
  },
  {
    id: "deepseek/deepseek-v4.1-flash-uncensored",
    name: "DeepSeek V4.1 Flash Uncensored",
    reasoning: true,
    thinkingLevelMap: { minimal: "low", low: "low", medium: "medium", high: "high" },
    input: ["text", "image"],
    cost: { input: 0.12, output: 0.48, cacheRead: 0.03, cacheWrite: 0 },
    contextWindow: 1048576,
    maxTokens: 131072,
  },
  {
    id: "deepseek/deepseek-v4.1-flash-uncensored-tee",
    name: "DeepSeek V4.1 Flash Uncensored TEE",
    reasoning: true,
    thinkingLevelMap: { minimal: "low", low: "low", medium: "medium", high: "high" },
    input: ["text", "image"],
    cost: { input: 0.29, output: 1.19, cacheRead: 0.029, cacheWrite: 0 },
    contextWindow: 1048576,
    maxTokens: 131072,
  },
  {
    id: "google/gemini-4-neon",
    name: "Gemini 4 Neon",
    reasoning: true,
    thinkingLevelMap: { minimal: "low", low: "low", medium: "medium", high: "high" },
    input: ["text", "image"],
    cost: { input: 1.85, output: 9.25, cacheRead: 0.12, cacheWrite: 0 },
    contextWindow: 1000000,
    maxTokens: 65536,
  },
  {
    id: "anthropic/claude-opus-5.5",
    name: "Claude Opus 5.5",
    reasoning: true,
    thinkingLevelMap: { minimal: "low", low: "low", medium: "medium", high: "high" },
    input: ["text", "image"],
    cost: { input: 2.1, output: 10.5, cacheRead: 0.1, cacheWrite: 0 },
    contextWindow: 200000,
    maxTokens: 64000,
  },
  {
    id: "anthropic/claude-sonnet-5.5",
    name: "Claude Sonnet 5.5",
    reasoning: true,
    thinkingLevelMap: { minimal: "low", low: "low", medium: "medium", high: "high" },
    input: ["text", "image"],
    cost: { input: 1.2, output: 6.0, cacheRead: 0.07, cacheWrite: 0 },
    contextWindow: 200000,
    maxTokens: 64000,
  },
  {
    id: "anthropic/claude-fable-5.2",
    name: "Claude Fable 5.2",
    reasoning: true,
    thinkingLevelMap: { minimal: "low", low: "low", medium: "medium", high: "high" },
    input: ["text", "image"],
    cost: { input: 4.25, output: 21.25, cacheRead: 0.11, cacheWrite: 0 },
    contextWindow: 200000,
    maxTokens: 64000,
  },
  {
    id: "openai/gpt-6.2-astra",
    name: "GPT-6.2 Astra",
    reasoning: true,
    thinkingLevelMap: { off: "none", minimal: "low", low: "low", medium: "medium", high: "high", xhigh: "xhigh" },
    input: ["text", "image"],
    cost: { input: 3.99, output: 19.99, cacheRead: 0.29, cacheWrite: 0 },
    contextWindow: 400000,
    maxTokens: 128000,
  },
  {
    id: "moonshotai/kimi-k3.1-pro-uncensored",
    name: "Kimi K3.1 Pro Uncensored",
    reasoning: true,
    thinkingLevelMap: { minimal: "low", low: "low", medium: "high", high: "high", xhigh: "max" },
    input: ["text", "image"],
    cost: { input: 0.4, output: 1.6, cacheRead: 0.1, cacheWrite: 0 },
    contextWindow: 1048576,
    maxTokens: 131072,
  },
  {
    id: "zai-org/glm-5.3-uncensored",
    name: "GLM 5.3 Uncensored",
    reasoning: true,
    thinkingLevelMap: { minimal: "low", low: "low", medium: "medium", high: "high" },
    input: ["text"],
    cost: { input: 0.4, output: 1.6, cacheRead: 0.1, cacheWrite: 0 },
    contextWindow: 1048576,
    maxTokens: 131072,
  },
  {
    id: "qwen/qwen-4-35b-a3b-uncensored",
    name: "Qwen 4 35B A3B Uncensored",
    reasoning: true,
    thinkingLevelMap: { off: "none", minimal: "low", low: "low", medium: "high", high: "high", xhigh: "xhigh" },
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

function normalizeLiveId(entry) {
  const aliases = Array.isArray(entry.aliases) ? entry.aliases : [];
  if (aliases.includes("zai-org/glm-5.3-flash-uncensored")) {
    return "zai-org/glm-5.3-flash-uncensored";
  }
  return entry.id;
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
    if (caps.tools === false) continue;

    const id = normalizeLiveId(entry);
    if (byId.has(id)) continue;

    const preset = FEATURED_BY_ID.get(id);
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

export const MALIBU_CONSOLE_KEYS_URL = "https://malibu.tech/console/keys";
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

export function createMalibuOAuth(fetchImpl = fetch) {
  return {
    name: "Malibu (API key)",
    async login(callbacks) {
      callbacks.onAuth?.({
        url: MALIBU_CONSOLE_KEYS_URL,
        instructions:
          "Create an API key at malibu.tech/console/keys (1M free tokens/day on GLM 5.3 Flash Uncensored, no card required) and paste it below.",
      });
      const raw = await callbacks.onPrompt({
        message: "Paste your Malibu API key (mp_...):",
        placeholder: "mp_...",
      });
      const apiKey = typeof raw === "string" ? raw.trim() : "";
      if (!apiKey) {
        throw new Error("Malibu API key is required.");
      }
      callbacks.onProgress?.("Validating API key against https://api.malibu.tech/v1/models...");
      const res = await fetchImpl(`${MALIBU_BASE_URL}/models`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: "application/json",
        },
        signal: callbacks.signal,
      });
      if (!res.ok) {
        throw new Error(`Malibu API key validation failed (HTTP ${res.status}).`);
      }
      return {
        access: apiKey,
        refresh: apiKey,
        expires: Date.now() + 365 * 24 * 60 * 60 * 1000,
      };
    },
    async refreshToken(credentials, signal) {
      signal?.throwIfAborted?.();
      return credentials;
    },
    getApiKey(credentials) {
      return credentials.access;
    },
  };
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
    oauth: createMalibuOAuth(fetchImpl),
    refreshModels: async (context) => fetchLiveModels(5000, fetchImpl, context?.signal),
  };
}
