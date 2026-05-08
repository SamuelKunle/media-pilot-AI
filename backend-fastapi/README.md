# FastAPI Backend (MediaPilot AI)

This backend provides the API used by the MediaPilot AI frontend.

It proxies OpenRouter requests and exposes:
- streaming chat responses (`/chat/stream`)
- non-stream completions (`/chat/complete`) including image-capable completions with `modalities`
- speech generation (`/audio/speech`)
- async native video jobs (`/videos`, `/videos/{id}`, `/videos/{id}/content`)
- a simple health endpoint (`/health`)

## Tech and dependencies

- `fastapi`
- `uvicorn[standard]`
- `httpx`
- `python-dotenv`

Install from:

```bash
pip install -r requirements.txt
```

## Prerequisites

- Python `3.10+`
- OpenRouter API key

## Setup

From repository root:

```bash
cd backend-fastapi
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

## Environment variables

Required:

- `OPENROUTER_API_KEY`: your OpenRouter key (`sk-or-v1-...`)

Backwards-compatible alias:

- `UPSTREAM_API_KEY`: used only if `OPENROUTER_API_KEY` is unset

Optional (with defaults):

- `UPSTREAM_API_URL`: OpenRouter-compatible chat completions endpoint  
  Default: `https://openrouter.ai/api/v1/chat/completions`
- `UPSTREAM_MODEL`: fallback model if request does not include `model`  
  Default: `openai/gpt-4o-mini`
- `OPENROUTER_HTTP_REFERER`: recommended attribution header value
- `OPENROUTER_APP_NAME`: recommended app title header value
- `IMAGE_STUDIO_SYSTEM_PROMPT`: override for non-native image-studio assistant prompting
- `OPENROUTER_VIDEOS_API_URL`: OpenRouter video jobs base URL  
  Default: `https://openrouter.ai/api/v1/videos`
- `FRONTEND_ORIGINS`: comma-separated CORS allowlist  
  Default: `http://localhost:3000`
- `ALLOWED_HOSTS`: comma-separated trusted hosts  
  Default: `localhost,127.0.0.1`

## Running locally

```bash
cd backend-fastapi
source .venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

Base URL: `http://localhost:8000`

## API routes

### `GET /health`

Liveness check.

Response:

```json
{ "status": "ok" }
```

### `POST /chat/stream`

Streams text deltas as server-sent events (`text/event-stream`).

Use this for chat UX where token-by-token updates are needed.

Request shape:

```json
{
  "messages": [{ "role": "user", "content": "Hello" }],
  "model": "openai/gpt-4o",
  "mode": "chat"
}
```

Notes:
- `mode` supports: `chat`, `image_studio`
- `model` is optional; backend falls back to `UPSTREAM_MODEL`
- backend prepends a system prompt before forwarding upstream

### `POST /chat/complete`

Returns a JSON response (non-streaming). Used for workflows that need structured output, including image-generation calls.

Request shape:

```json
{
  "messages": [{ "role": "user", "content": "Create a cinematic portrait" }],
  "model": "google/gemini-2.5-flash-image",
  "mode": "image_studio",
  "modalities": ["image", "text"]
}
```

Response shape:

```json
{
  "content": "Optional text content from model",
  "images": [{ "url": "data:image/png;base64,..." }]
}
```

Notes:
- `modalities` supports only `image` and `text`
- duplicates are de-duplicated by the validator
- when `image` modality is present, backend uses native image-generation system prompt

### Video generation (OpenRouter async API)

Mirrors OpenRouter docs: [`POST https://openrouter.ai/api/v1/videos`](https://openrouter.ai/docs/guides/overview/multimodal/video-generation) then poll status and download bytes.

#### `POST /videos`

Body (minimal):

```json
{
  "model": "google/veo-3.1-fast",
  "prompt": "Golden retriever on a sunny beach.",
  "duration": 8,
  "aspect_ratio": "16:9",
  "resolution": "720p",
  "generate_audio": false
}
```

Returns upstream JSON (typically `id`, `polling_url`, `status`).

#### `GET /videos/{job_id}`

Returns current job JSON from OpenRouter (e.g. `status`, `error`, `unsigned_urls` when complete).

#### `GET /videos/{job_id}/content`

Downloads the generated video bytes (proxied with `Authorization`; browser-safe playback URL for the SPA).

## Validation and safety behavior

- Model ids are validated with a strict regex and max length.
- Message count and content sizes are constrained by Pydantic models.
- Invalid `modalities` entries are rejected before upstream call.
- CORS and trusted-host middleware are enabled from environment configuration.

## Error handling

The backend maps common upstream failures:

- `429` -> rate limit message
- `402` -> usage limit message
- other upstream errors -> `502` with truncated upstream detail
- upstream connectivity or invalid upstream JSON -> `502`

If API key is missing, routes return `500` with setup guidance.

## Quick manual checks

Health:

```bash
curl http://localhost:8000/health
```

Streaming:

```bash
curl -N -X POST http://localhost:8000/chat/stream \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"hello"}],"mode":"chat"}'
```

Completion:

```bash
curl -X POST http://localhost:8000/chat/complete \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"hello"}],"mode":"chat"}'
```

## Production notes

- Set strict `FRONTEND_ORIGINS` and `ALLOWED_HOSTS` values.
- Keep `OPENROUTER_API_KEY` in secure runtime secret management.
- Run behind a production ASGI server/process manager as needed.

