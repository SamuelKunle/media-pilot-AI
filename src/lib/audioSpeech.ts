const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export type AudioSpeechPayload = {
  input: string;
  voice?: string;
  model?: string;
  response_format?: "mp3" | "wav" | "opus";
};

/** Generate speech audio and return a local object URL for playback. */
export async function audioSpeech(payload: AudioSpeechPayload): Promise<{ url: string; mimeType: string }> {
  const res = await fetch(`${API_BASE}/audio/speech`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    let msg = `Error ${res.status}`;
    try {
      const data = (await res.json()) as { detail?: unknown };
      if (typeof data.detail === "string") msg = data.detail;
      else if (data.detail != null) msg = JSON.stringify(data.detail);
    } catch {
      // Ignore parse error and keep status message.
    }
    throw new Error(msg);
  }

  const blob = await res.blob();
  return {
    url: URL.createObjectURL(blob),
    mimeType: blob.type || "audio/mpeg",
  };
}
