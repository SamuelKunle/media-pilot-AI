function extensionFromDataUrl(url: string): string {
  const m = /^data:image\/(png|jpe?g|webp|gif)/i.exec(url);
  if (!m) return "png";
  const t = m[1].toLowerCase();
  if (t === "jpeg" || t === "jpg") return "jpg";
  return t;
}

function defaultBaseName(index: number): string {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  return index > 0 ? `mediapilot-image-${stamp}-${index + 1}` : `mediapilot-image-${stamp}`;
}

/**
 * Saves an image locally. Supports data URLs (OpenRouter-native) and http(s)
 * blobs when CORS allows; otherwise surfaces an error for the caller to toast.
 */
export async function downloadImageFromUrl(src: string, index = 0): Promise<void> {
  const base = defaultBaseName(index);

  if (src.startsWith("data:image/")) {
    const ext = extensionFromDataUrl(src);
    const a = document.createElement("a");
    a.href = src;
    a.download = `${base}.${ext}`;
    a.rel = "noopener noreferrer";
    a.click();
    return;
  }

  const res = await fetch(src, { mode: "cors" });
  if (!res.ok) {
    throw new Error(`Download failed (${res.status}).`);
  }
  const blob = await res.blob();
  const ct = blob.type || "";
  let ext = "png";
  if (ct.includes("jpeg")) ext = "jpg";
  else if (ct.includes("webp")) ext = "webp";
  else if (ct.includes("gif")) ext = "gif";
  else if (ct.includes("png")) ext = "png";

  const objectUrl = URL.createObjectURL(blob);
  try {
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = `${base}.${ext}`;
    a.rel = "noopener noreferrer";
    a.click();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
