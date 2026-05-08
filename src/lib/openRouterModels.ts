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
