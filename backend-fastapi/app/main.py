import json
import os
import re
from typing import Any, Literal

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse, Response, StreamingResponse
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

load_dotenv()

app = FastAPI(title="MediaPilot AI API")

frontend_origins = os.getenv("FRONTEND_ORIGINS", "http://localhost:3000")
allowed_origins = [origin.strip() for origin in frontend_origins.split(",") if origin.strip()]
allowed_hosts_env = os.getenv("ALLOWED_HOSTS", "localhost,127.0.0.1")
allowed_hosts = [host.strip() for host in allowed_hosts_env.split(",") if host.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["POST", "GET", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=allowed_hosts)

# OpenRouter: https://openrouter.ai/docs — OpenAI-compatible POST /v1/chat/completions
UPSTREAM_API_URL = os.getenv(
    "UPSTREAM_API_URL",
    "https://openrouter.ai/api/v1/chat/completions",
)
DEFAULT_MODEL = os.getenv("UPSTREAM_MODEL", "openai/gpt-4o-mini")

MODEL_ID_RE = re.compile(r"^[a-zA-Z0-9/._\-:]+$")
JOB_ID_RE = re.compile(r"^[a-zA-Z0-9_-]+$")

DATA_IMAGE_PREFIX_RE = re.compile(
    r"^data:image/(?:png|jpe?g|webp|gif);base64,",
    re.IGNORECASE,
)
MULTIMODAL_MAX_JSON_BYTES = 16 * 1024 * 1024
REFERENCE_DATA_URI_MAX_LEN = 14 * 1024 * 1024
PUBLIC_IMAGE_URL_MAX_LEN = 16384


def _validate_reference_image_url(url: str) -> None:
    if url.startswith("data:"):
        if len(url) > REFERENCE_DATA_URI_MAX_LEN:
            raise ValueError("Embedded reference image is too large; use a smaller file or a public URL.")
        semi = url.find(";")
        head = url[: min(semi + 24, len(url))] if semi > 0 else url[:80]
        if ";base64," not in head.lower():
            raise ValueError("Data URI must include base64-encoded image data.")
        if not DATA_IMAGE_PREFIX_RE.match(url):
            raise ValueError("Data URI must use image/png, image/jpeg, image/webp, or image/gif.")
        comma = url.find(",", 11)
        if comma < 0 or comma >= len(url) - 16:
            raise ValueError("Malformed image data URI.")
        return
    if url.startswith(("https://", "http://")):
        if len(url) > PUBLIC_IMAGE_URL_MAX_LEN:
            raise ValueError("Public image URL is too long.")
        return
    raise ValueError("Image URL must start with https://, http://, or data:image/…;base64,")


def _normalize_multimodal_parts(parts: list[Any]) -> list[dict[str, Any]]:
    if len(parts) < 1 or len(parts) > 24:
        raise ValueError("Multimodal messages need 1–24 content parts.")

    blob = json.dumps(parts, default=str).encode("utf-8")
    if len(blob) > MULTIMODAL_MAX_JSON_BYTES:
        raise ValueError("Multimodal request too large; shrink the reference image.")

    out: list[dict[str, Any]] = []
    for part in parts:
        if not isinstance(part, dict):
            raise ValueError("Each multimodal part must be a JSON object.")
        pt = part.get("type")
        if pt == "text":
            text_val = part.get("text")
            if not isinstance(text_val, str):
                raise ValueError("Text part needs a string `text` field.")
            s = text_val.strip()
            if not (1 <= len(s) <= 8000):
                raise ValueError("Text instruction length must be 1–8000 characters.")
            out.append({"type": "text", "text": s})
        elif pt == "image_url":
            iu = part.get("image_url")
            if not isinstance(iu, dict):
                raise ValueError("Image part needs an `image_url` object.")
            url = iu.get("url")
            if not isinstance(url, str):
                raise ValueError("Image part needs `image_url.url`.")
            url_s = url.strip()
            _validate_reference_image_url(url_s)
            out.append({"type": "image_url", "image_url": {"url": url_s}})
        else:
            raise ValueError(f"Unsupported multimodal part type: {pt!r}.")
    return out


SYSTEM_PROMPT = (
    "You are MediaPilot AI, a helpful, knowledgeable AI assistant. "
    "You're part of MediaPilot AI, which provides tools for writing, "
    "coding, image direction, video planning, audio, and more. Be concise, friendly, and helpful. "
    "Use markdown formatting for structured responses."
)

IMAGE_STUDIO_SYSTEM_PROMPT = os.getenv(
    "IMAGE_STUDIO_SYSTEM_PROMPT",
    (
        "You are MediaPilot Image Studio, a senior art director and visual concept lead. "
        "You help users refine prompts, art direction, composition, lighting, palettes, and technical specs "
        "for still images and transformations. Be vivid and practical. Use clear sections and markdown."
    ),
)


class StreamChatMessage(BaseModel):
    role: Literal["user", "assistant", "system"]
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    messages: list[StreamChatMessage] = Field(min_length=1, max_length=30)
    model: str | None = Field(default=None, max_length=128)
    mode: Literal["chat", "image_studio"] = "chat"

    @field_validator("model")
    @classmethod
    def validate_model_id(cls, v: str | None) -> str | None:
        if v is None:
            return None
        s = v.strip()
        if not s:
            return None
        if len(s) > 128 or not MODEL_ID_RE.match(s):
            raise ValueError("Invalid model identifier")
        return s


class CompletionChatMessage(BaseModel):
    """Plain string `content` or multimodal parts for image-to-image (user messages only)."""

    model_config = ConfigDict(extra="forbid")

    role: Literal["user", "assistant", "system"]
    content: Any

    @model_validator(mode="after")
    def _validate_completion_content(self) -> "CompletionChatMessage":
        r = self.role
        c = self.content
        if r != "user":
            if not isinstance(c, str):
                raise ValueError("Assistant and system messages must use plain string content.")
            s = c.strip()
            if not (1 <= len(s) <= 32000):
                raise ValueError("Invalid message length.")
            self.content = s
            return self
        if isinstance(c, str):
            s = c.strip()
            if not (1 <= len(s) <= 32000):
                raise ValueError("Prompt length must be 1–32000 characters.")
            self.content = s
            return self
        if isinstance(c, list):
            self.content = _normalize_multimodal_parts(c)
            return self
        raise ValueError("User content must be a string or a JSON array of multimodal parts.")


class ChatCompleteRequest(BaseModel):
    """JSON completion (non-stream) — supports OpenRouter `modalities` e.g. native image generation."""

    messages: list[CompletionChatMessage] = Field(min_length=1, max_length=30)
    model: str | None = Field(default=None, max_length=128)
    mode: Literal["chat", "image_studio"] = "chat"
    modalities: list[str] = Field(default_factory=list)

    @field_validator("model")
    @classmethod
    def validate_model_id_complete(cls, v: str | None) -> str | None:
        if v is None:
            return None
        s = v.strip()
        if not s:
            return None
        if len(s) > 128 or not MODEL_ID_RE.match(s):
            raise ValueError("Invalid model identifier")
        return s

    @field_validator("modalities")
    @classmethod
    def validate_modalities(cls, v: list[str]) -> list[str]:
        allowed = frozenset({"image", "text"})
        out: list[str] = []
        for x in v:
            if x not in allowed:
                raise ValueError("modalities entries must be 'image' and/or 'text'")
            if x not in out:
                out.append(x)
        return out


class VideoStartRequest(BaseModel):
    model: str = Field(min_length=1, max_length=128)
    prompt: str = Field(min_length=1, max_length=4000)
    duration: int | None = Field(default=None, ge=2, le=120)
    aspect_ratio: str | None = Field(default=None, max_length=16)
    resolution: str | None = Field(default=None, max_length=16)
    generate_audio: bool | None = None

    @field_validator("model")
    @classmethod
    def validate_video_model_id(cls, v: str) -> str:
        s = v.strip()
        if not s or len(s) > 128 or not MODEL_ID_RE.match(s):
            raise ValueError("Invalid model identifier")
        return s


class AudioSpeechRequest(BaseModel):
    input: str = Field(min_length=1, max_length=4000)
    voice: str | None = Field(default=None, max_length=64)
    model: str | None = Field(default=None, max_length=128)
    response_format: Literal["mp3", "wav", "opus"] = "mp3"

    @field_validator("model")
    @classmethod
    def validate_model_id_audio(cls, v: str | None) -> str | None:
        if v is None:
            return None
        s = v.strip()
        if not s:
            return None
        if len(s) > 128 or not MODEL_ID_RE.match(s):
            raise ValueError("Invalid model identifier")
        return s

    @field_validator("voice")
    @classmethod
    def validate_voice_id(cls, v: str | None) -> str | None:
        if v is None:
            return None
        s = v.strip()
        if not s:
            return None
        if len(s) > 64 or not MODEL_ID_RE.match(s):
            raise ValueError("Invalid voice identifier")
        return s


NATIVE_IMAGE_SYSTEM_PROMPT = (
    "You are MediaPilot Image Studio. Generate visuals that match the user's request. "
    "Offer a very short caption only when helpful."
)


def _system_for_completion(mode: str, modalities: list[str]) -> str:
    if "image" in modalities:
        return NATIVE_IMAGE_SYSTEM_PROMPT
    if mode == "image_studio":
        return IMAGE_STUDIO_SYSTEM_PROMPT
    return SYSTEM_PROMPT


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


def _openrouter_api_key() -> str | None:
    """Prefer OPENROUTER_API_KEY; UPSTREAM_API_KEY remains as a backwards-compatible alias."""
    return os.getenv("OPENROUTER_API_KEY") or os.getenv("UPSTREAM_API_KEY")


def _openrouter_http_headers(api_key: str, *, json_body: bool) -> dict[str, str]:
    headers: dict[str, str] = {
        "Authorization": f"Bearer {api_key}",
    }
    if json_body:
        headers["Content-Type"] = "application/json"
    referer = os.getenv("OPENROUTER_HTTP_REFERER", "").strip()
    if referer:
        headers["HTTP-Referer"] = referer
    headers["X-Title"] = os.getenv("OPENROUTER_APP_NAME", "MediaPilot AI").strip() or "MediaPilot AI"
    return headers


def _upstream_headers(api_key: str) -> dict[str, str]:
    if "openrouter.ai" in UPSTREAM_API_URL.lower():
        return _openrouter_http_headers(api_key, json_body=True)
    return {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }


def _speech_url() -> str:
    return os.getenv("UPSTREAM_AUDIO_SPEECH_URL", "https://openrouter.ai/api/v1/audio/speech")


def _speech_default_candidates() -> list[str]:
    configured = os.getenv("UPSTREAM_AUDIO_SPEECH_MODEL", "").strip()
    defaults = [
        "openai/gpt-4o-mini-tts-2025-12-15",
        "google/gemini-3.1-flash-tts-preview",
    ]
    out: list[str] = []
    if configured:
        out.append(configured)
    for model in defaults:
        if model not in out:
            out.append(model)
    return out


def _videos_api_base() -> str:
    return os.getenv("OPENROUTER_VIDEOS_API_URL", "https://openrouter.ai/api/v1/videos").rstrip("/")


@app.post("/chat/stream")
async def chat_stream(payload: ChatRequest):
    api_key = _openrouter_api_key()
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="OPENROUTER_API_KEY is not configured (paste your OpenRouter key in backend-fastapi/.env)",
        )

    model = payload.model or DEFAULT_MODEL
    system = IMAGE_STUDIO_SYSTEM_PROMPT if payload.mode == "image_studio" else SYSTEM_PROMPT

    request_body = {
        "model": model,
        "stream": True,
        "messages": [
            {"role": "system", "content": system},
            *[m.model_dump() for m in payload.messages],
        ],
    }

    headers = _upstream_headers(api_key)
    timeout = httpx.Timeout(connect=20.0, read=180.0, write=20.0, pool=20.0)

    async def relay():
        async with httpx.AsyncClient(timeout=timeout) as client:
            async with client.stream(
                "POST",
                UPSTREAM_API_URL,
                headers=headers,
                json=request_body,
            ) as response:
                if response.status_code >= 400:
                    error_body = await response.aread()
                    detail = error_body.decode("utf-8", errors="ignore")
                    if response.status_code == 429:
                        raise HTTPException(
                            status_code=429,
                            detail="Rate limit exceeded. Please try again.",
                        )
                    if response.status_code == 402:
                        raise HTTPException(
                            status_code=402,
                            detail="Usage limit reached. Please try again later.",
                        )
                    raise HTTPException(
                        status_code=502,
                        detail=f"Upstream error ({response.status_code}): {detail[:400]}",
                    )
                async for chunk in response.aiter_bytes():
                    if chunk:
                        yield chunk

    try:
        return StreamingResponse(relay(), media_type="text/event-stream")
    except HTTPException:
        raise
    except Exception as exc:
        return JSONResponse(status_code=500, content={"detail": str(exc)})


@app.post("/chat/complete")
async def chat_complete(payload: ChatCompleteRequest):
    api_key = _openrouter_api_key()
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="OPENROUTER_API_KEY is not configured (paste your OpenRouter key in backend-fastapi/.env)",
        )

    model = payload.model or DEFAULT_MODEL
    system = _system_for_completion(payload.mode, payload.modalities)

    request_body: dict = {
        "model": model,
        "stream": False,
        "messages": [
            {"role": "system", "content": system},
            *[m.model_dump(mode="json") for m in payload.messages],
        ],
    }
    if payload.modalities:
        request_body["modalities"] = payload.modalities

    headers = _upstream_headers(api_key)
    timeout = httpx.Timeout(connect=30.0, read=300.0, write=30.0, pool=30.0)

    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            response = await client.post(
                UPSTREAM_API_URL,
                headers=headers,
                json=request_body,
            )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Upstream connection failed: {exc}") from exc

    if response.status_code >= 400:
        detail = response.text
        if response.status_code == 429:
            raise HTTPException(status_code=429, detail="Rate limit exceeded. Please try again.")
        if response.status_code == 402:
            raise HTTPException(status_code=402, detail="Usage limit reached. Please try again later.")
        raise HTTPException(status_code=502, detail=f"Upstream error ({response.status_code}): {detail[:800]}")

    try:
        parsed = response.json()
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Invalid JSON from upstream: {exc}") from exc

    try:
        choice = parsed["choices"][0]
        message = choice.get("message") or {}
        content = message.get("content") or ""
        if not isinstance(content, str):
            content = str(content) if content else ""

        images_out: list[dict[str, str]] = []
        for im in message.get("images") or []:
            if not isinstance(im, dict):
                continue
            url_obj = im.get("image_url") or im.get("imageUrl")
            url: str | None = None
            if isinstance(url_obj, dict):
                url = url_obj.get("url")
            elif isinstance(url_obj, str):
                url = url_obj
            if url and isinstance(url, str):
                images_out.append({"url": url})
    except (KeyError, IndexError, TypeError) as exc:
        raise HTTPException(status_code=502, detail=f"Unexpected upstream shape: {exc}") from exc

    return {"content": content, "images": images_out}


@app.post("/audio/speech")
async def audio_speech(payload: AudioSpeechRequest):
    api_key = _openrouter_api_key()
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="OPENROUTER_API_KEY is not configured (paste your OpenRouter key in backend-fastapi/.env)",
        )

    headers = _upstream_headers(api_key)
    timeout = httpx.Timeout(connect=30.0, read=300.0, write=30.0, pool=30.0)
    candidate_models = [payload.model] if payload.model else _speech_default_candidates()
    last_status = 502
    last_detail = "Unknown speech generation error"

    async with httpx.AsyncClient(timeout=timeout) as client:
        for model_id in candidate_models:
            request_body: dict[str, str] = {
                "model": model_id,
                "input": payload.input,
                "voice": payload.voice or "alloy",
                "response_format": payload.response_format,
            }
            try:
                response = await client.post(
                    _speech_url(),
                    headers=headers,
                    json=request_body,
                )
            except Exception as exc:
                raise HTTPException(status_code=502, detail=f"Upstream connection failed: {exc}") from exc

            if response.status_code < 400:
                media_type = response.headers.get("content-type", "audio/mpeg")
                return StreamingResponse(
                    iter([response.content]),
                    media_type=media_type,
                    headers={"Cache-Control": "no-store"},
                )

            detail = response.text
            last_status = response.status_code
            last_detail = detail[:800]

            if response.status_code == 429:
                raise HTTPException(status_code=429, detail="Rate limit exceeded. Please try again.")
            if response.status_code == 402:
                raise HTTPException(status_code=402, detail="Usage limit reached. Please try again later.")

            low = detail.lower()
            model_missing = "does not exist" in low or "not found" in low
            if response.status_code == 400 and model_missing and payload.model is None:
                continue
            break

    raise HTTPException(status_code=502, detail=f"Upstream error ({last_status}): {last_detail}")


@app.post("/videos")
async def video_start(payload: VideoStartRequest):
    api_key = _openrouter_api_key()
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="OPENROUTER_API_KEY is not configured (paste your OpenRouter key in backend-fastapi/.env)",
        )

    body: dict[str, Any] = {"model": payload.model, "prompt": payload.prompt}
    if payload.duration is not None:
        body["duration"] = payload.duration
    if payload.aspect_ratio and payload.aspect_ratio.strip():
        body["aspect_ratio"] = payload.aspect_ratio.strip()
    if payload.resolution and payload.resolution.strip():
        body["resolution"] = payload.resolution.strip()
    if payload.generate_audio is not None:
        body["generate_audio"] = payload.generate_audio

    url = _videos_api_base()
    headers = _openrouter_http_headers(api_key, json_body=True)
    timeout = httpx.Timeout(connect=30.0, read=120.0, write=30.0, pool=30.0)

    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            response = await client.post(url, headers=headers, json=body)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Upstream connection failed: {exc}") from exc

    detail = response.text
    if response.status_code >= 400:
        if response.status_code == 429:
            raise HTTPException(status_code=429, detail="Rate limit exceeded. Please try again.")
        if response.status_code == 402:
            raise HTTPException(status_code=402, detail="Usage limit reached. Please try again later.")
        raise HTTPException(status_code=502, detail=f"Upstream error ({response.status_code}): {detail[:800]}")

    try:
        parsed = response.json()
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Invalid JSON from upstream: {exc}") from exc

    return parsed


@app.get("/videos/{job_id}")
async def video_poll(job_id: str):
    if not JOB_ID_RE.match(job_id):
        raise HTTPException(status_code=400, detail="Invalid job identifier")

    api_key = _openrouter_api_key()
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="OPENROUTER_API_KEY is not configured (paste your OpenRouter key in backend-fastapi/.env)",
        )

    url = f"{_videos_api_base()}/{job_id}"
    headers = _openrouter_http_headers(api_key, json_body=False)
    timeout = httpx.Timeout(connect=30.0, read=120.0, write=30.0, pool=30.0)

    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            response = await client.get(url, headers=headers)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Upstream connection failed: {exc}") from exc

    detail = response.text
    if response.status_code >= 400:
        raise HTTPException(status_code=502, detail=f"Upstream error ({response.status_code}): {detail[:1200]}")

    try:
        return response.json()
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Invalid JSON from upstream: {exc}") from exc


@app.get("/videos/{job_id}/content")
async def video_download(job_id: str, index: int = 0):
    if not JOB_ID_RE.match(job_id):
        raise HTTPException(status_code=400, detail="Invalid job identifier")

    api_key = _openrouter_api_key()
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="OPENROUTER_API_KEY is not configured (paste your OpenRouter key in backend-fastapi/.env)",
        )

    base = _videos_api_base()
    upstream_url = f"{base}/{job_id}/content"
    headers = _openrouter_http_headers(api_key, json_body=False)
    timeout = httpx.Timeout(connect=30.0, read=600.0, write=30.0, pool=60.0)

    try:
        async with httpx.AsyncClient(timeout=timeout, follow_redirects=True) as client:
            response = await client.get(upstream_url, headers=headers, params={"index": index})
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Upstream connection failed: {exc}") from exc

    detail = response.text
    if response.status_code >= 400:
        raise HTTPException(status_code=502, detail=f"Upstream error ({response.status_code}): {detail[:800]}")

    media_type = response.headers.get("content-type") or "video/mp4"
    return Response(
        content=response.content,
        media_type=media_type,
        headers={"Cache-Control": "no-store"},
    )
