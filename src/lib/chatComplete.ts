const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

/** OpenRouter / OpenAI-style multimodal user content (image-to-image, etc.). */
export type ChatMultimodalPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export type ChatCompleteMessagePayload = {
  role: "user" | "assistant" | "system";
  content: string | ChatMultimodalPart[];
};

export type ChatCompletePayload = {
  messages: ChatCompleteMessagePayload[];
  model: string;
  mode: "chat" | "image_studio";
  modalities: ("image" | "text")[];
};

export type ChatCompleteResult = {
  content: string;
  images: { url: string }[];
};

/** Non-stream completion (native image generation, etc.). */
export async function chatComplete(payload: ChatCompletePayload): Promise<ChatCompleteResult> {
  const res = await fetch(`${API_BASE}/chat/complete`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as ChatCompleteResult & { detail?: unknown };

  if (!res.ok) {
    const detail = data.detail;
    let msg = `Error ${res.status}`;
    if (typeof detail === "string") msg = detail;
    else if (detail != null) msg = JSON.stringify(detail);
    throw new Error(msg);
  }

  return {
    content: data.content ?? "",
    images: Array.isArray(data.images) ? data.images : [],
  };
}
