/**
 * OpenRouter presets — ids should match https://openrouter.ai/models?output_modalities=image
 *
 * Image Studio only lists models with **image** output modality (pixels via `modalities` + `/chat/complete`).
 */

export type ModelPresetItem = {
  id: string;
  label: string;
  hint?: string;
};

/**
 * Curated image-generation models (OpenRouter image output). Keep in sync with the models catalog.
 * @see https://openrouter.ai/docs/guides/overview/multimodal/image-generation
 */
export const OPENROUTER_NATIVE_IMAGE_MODEL_PRESETS: ModelPresetItem[] = [
  { id: "google/gemini-2.5-flash-image", label: "Gemini 2.5 Flash Image", hint: "Google · fast image generation" },
  {
    id: "google/gemini-3.1-flash-image-preview",
    label: "Gemini 3.1 Flash Image (preview)",
    hint: "Google · extended aspect ratios / sizes",
  },
  { id: "black-forest-labs/flux.2-pro", label: "FLUX.2 Pro", hint: "BFL · high quality" },
  { id: "black-forest-labs/flux.2-flex", label: "FLUX.2 Flex", hint: "BFL · flexible layout" },
  { id: "sourceful/riverflow-v2-fast", label: "Riverflow v2 Fast", hint: "Sourceful · fast" },
  { id: "sourceful/riverflow-v2-pro", label: "Riverflow v2 Pro", hint: "Sourceful · pro" },
  {
    id: "sourceful/riverflow-v2-standard-preview",
    label: "Riverflow v2 Standard (preview)",
    hint: "Sourceful · standard preview",
  },
];

export const OPENROUTER_NATIVE_IMAGE_MODEL_IDS = new Set<string>(
  OPENROUTER_NATIVE_IMAGE_MODEL_PRESETS.map((p) => p.id),
);

/** True if this id is one of our curated image-generation presets (custom ids are not checked). */
export function isCatalogOpenRouterImageModel(modelId: string): boolean {
  const id = modelId.trim();
  return id.length > 0 && OPENROUTER_NATIVE_IMAGE_MODEL_IDS.has(id);
}

/**
 * OpenRouter request `modalities` per provider. Image-only models must not request `text`.
 */
export function getModalitiesForNativeImageModel(modelId: string): ("image" | "text")[] {
  const id = modelId.trim();
  if (id.startsWith("black-forest-labs/flux.")) {
    return ["image"];
  }
  if (id.startsWith("sourceful/")) {
    return ["image"];
  }
  return ["image", "text"];
}

/** Strong general-purpose chat & reasoning models (text output) — Chat screen only. */
export const OPENROUTER_CHAT_MODEL_PRESETS: ModelPresetItem[] = [
  { id: "openai/gpt-4o", label: "GPT-4o", hint: "General · vision-capable multimodal chat" },
  { id: "anthropic/claude-3.5-sonnet", label: "Claude 3.5 Sonnet", hint: "General · long-context quality" },
  { id: "google/gemini-2.0-flash-001", label: "Gemini 2.0 Flash", hint: "Fast · cost-effective multimodal chat" },
  { id: "deepseek/deepseek-chat", label: "DeepSeek Chat", hint: "General · strong coder / analyst tones" },
  { id: "mistralai/mistral-small-3.1-24b-instruct", label: "Mistral Small 3.1", hint: "Fast · multilingual instruct" },
  { id: "openai/gpt-4o-mini", label: "GPT-4o mini", hint: "Fast · economical" },
  { id: "meta-llama/llama-3.3-70b-instruct", label: "Llama 3.3 70B Instruct", hint: "Open weights · general chat" },
];

export const OPENROUTER_DEFAULT_CHAT_MODEL = "openai/gpt-4o";

/** Default Image Studio selection — must stay in OPENROUTER_NATIVE_IMAGE_MODEL_IDS. */
export const OPENROUTER_DEFAULT_IMAGE_STUDIO_MODEL = "google/gemini-2.5-flash-image";

export const CUSTOM_MODEL_VALUE = "__custom__";

/** Video preset with allowed clip lengths (seconds) from OpenRouter `GET /api/v1/videos/models` → `supported_durations`. */
export type VideoModelPresetItem = ModelPresetItem & {
  supportedDurations: number[];
};

/** Inclusive range helper — e.g. 3–15 → twelve discrete provider-supported seconds. */
function secondsRangeInclusive(min: number, max: number): number[] {
  const out: number[] = [];
  for (let s = min; s <= max; s += 1) out.push(s);
  return out;
}

/**
 * Curated native video models. Durations must stay aligned with:
 * `curl -s "https://openrouter.ai/api/v1/videos/models"` → `supported_durations`
 */
export const OPENROUTER_NATIVE_VIDEO_MODEL_PRESETS: VideoModelPresetItem[] = [
  { id: "google/veo-3.1-fast", label: "Veo 3.1 Fast", hint: "Google · fast turnaround", supportedDurations: [4, 6, 8] },
  { id: "google/veo-3.1-lite", label: "Veo 3.1 Lite", hint: "Google · lighter / economical", supportedDurations: [4, 6, 8] },
  { id: "google/veo-3.1", label: "Veo 3.1", hint: "Google · high quality", supportedDurations: [4, 6, 8] },
  {
    id: "kwaivgi/kling-v3.0-pro",
    label: "Kling Video v3 Pro",
    hint: "Kuaishou · pro",
    supportedDurations: secondsRangeInclusive(3, 15),
  },
  {
    id: "kwaivgi/kling-v3.0-std",
    label: "Kling Video v3 Standard",
    hint: "Kuaishou · standard",
    supportedDurations: secondsRangeInclusive(3, 15),
  },
  { id: "minimax/hailuo-2.3", label: "MiniMax Hailuo 2.3", hint: "MiniMax", supportedDurations: [6, 10] },
  {
    id: "bytedance/seedance-2.0-fast",
    label: "ByteDance Seedance 2.0 Fast",
    hint: "Fast motion",
    supportedDurations: secondsRangeInclusive(4, 15),
  },
  {
    id: "alibaba/wan-2.7",
    label: "Alibaba Wan 2.7",
    hint: "Text / image-to-video capable",
    supportedDurations: secondsRangeInclusive(2, 10),
  },
];

export const OPENROUTER_NATIVE_VIDEO_MODEL_IDS = new Set<string>(
  OPENROUTER_NATIVE_VIDEO_MODEL_PRESETS.map((p) => p.id),
);

/** Union of all preset durations — used when the user picks Custom (unknown model). */
const VIDEO_DURATION_FALLBACK_PRESET_UNION: number[] = (() => {
  const merged = new Set<number>();
  for (const p of OPENROUTER_NATIVE_VIDEO_MODEL_PRESETS) {
    for (const s of p.supportedDurations) merged.add(s);
  }
  return [...merged].sort((a, b) => a - b);
})();

function uniqueSortedSeconds(values: number[]): number[] {
  return [...new Set(values)].sort((a, b) => a - b);
}

/**
 * Allowed duration(s) in seconds for this model id.
 * Catalog presets use OpenRouter’s `supported_durations`; Custom uses a broad union (provider may still reject).
 */
export function getSupportedVideoDurationsForModelId(modelId: string): number[] {
  const id = modelId.trim();
  const preset = OPENROUTER_NATIVE_VIDEO_MODEL_PRESETS.find((p) => p.id === id);
  if (preset?.supportedDurations.length) return uniqueSortedSeconds(preset.supportedDurations);
  if (VIDEO_DURATION_FALLBACK_PRESET_UNION.length) return VIDEO_DURATION_FALLBACK_PRESET_UNION;
  return [4, 6, 8];
}

/** If `currentSec` is not offered by the model, pick the nearest allowed value. */
export function coerceVideoDurationToAllowed(currentSec: number, allowed: number[]): number {
  if (allowed.length === 0) return Math.max(1, Math.round(currentSec));
  const n = Number.isFinite(currentSec) ? Math.round(currentSec) : allowed[0];
  if (allowed.includes(n)) return n;
  return allowed.reduce((best, d) => (Math.abs(d - n) < Math.abs(best - n) ? d : best));
}

/** Prefer common clip lengths when initializing or switching models. */
export function pickPreferredVideoDuration(allowed: number[]): number {
  if (!allowed.length) return 8;
  const prefs = [8, 6, 4, 10, 12, 5, 15, 16, 20, 2, 3];
  for (const p of prefs) {
    if (allowed.includes(p)) return p;
  }
  return allowed[Math.min(allowed.length - 1, Math.floor(allowed.length / 2))];
}

/** Default Video Studio model — keep in presets or user Custom. */
export const OPENROUTER_DEFAULT_VIDEO_STUDIO_MODEL = "google/veo-3.1-fast";
