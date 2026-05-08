const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export type VideoStartPayload = {
  model: string;
  prompt: string;
  duration?: number;
  aspect_ratio?: string;
  resolution?: string;
  generate_audio?: boolean;
};

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { detail?: unknown };
    const d = data.detail;
    if (typeof d === "string") return d;
    if (d != null) return JSON.stringify(d);
  } catch {
    // ignore
  }
  return `Error ${res.status}`;
}

/** Submit async video job to backend (proxies OpenRouter `POST /v1/videos`). */
export async function startVideoJob(payload: VideoStartPayload): Promise<{ id: string; status?: string }> {
  const res = await fetch(`${API_BASE}/videos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = (await res.json()) as { id?: unknown; status?: string };
  const id =
    typeof data.id === "string" && data.id.trim().length > 0
      ? data.id.trim()
      : typeof data.id === "number" && Number.isFinite(data.id)
        ? String(data.id)
        : "";
  if (!id) throw new Error("Invalid start response from server.");
  return { id, status: data.status };
}

/** Poll job status JSON (proxies OpenRouter `GET /v1/videos/{id}`). */
export async function pollVideoJob(jobId: string): Promise<Record<string, unknown>> {
  const res = await fetch(`${API_BASE}/videos/${encodeURIComponent(jobId)}`);
  if (!res.ok) throw new Error(await parseError(res));
  return (await res.json()) as Record<string, unknown>;
}

/** Playback URL served by FastAPI — proxies authenticated download from OpenRouter. */
export function videoPlaybackUrl(jobId: string): string {
  return `${API_BASE}/videos/${encodeURIComponent(jobId)}/content`;
}

export function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(Object.assign(new Error("Cancelled"), { name: "AbortError" }));
      return;
    }

    let timerId: number | undefined;

    const onAbort = () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
      signal.removeEventListener("abort", onAbort);
      reject(Object.assign(new Error("Cancelled"), { name: "AbortError" }));
    };

    timerId = window.setTimeout(() => {
      timerId = undefined;
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    signal.addEventListener("abort", onAbort, { once: true });
  });
}
