# MediaPilot AI

MediaPilot AI is a full-stack app with:
- a `Next.js` frontend for Chat, Image Studio, Video Studio, and Audio Studio
- a `FastAPI` backend that proxies requests to OpenRouter

The project is optimized for local development with strict TypeScript checks and cache-cleaning scripts that reduce common Next.js runtime issues.

Studio features talk to OpenRouter **through the FastAPI backend** (API keys stay on the server; the browser calls your `NEXT_PUBLIC_API_BASE_URL`).

## What this app does

- `Chat`: streaming text/multimodal responses (`POST /chat/stream` → OpenRouter chat completions)
- `Image Studio`: native image generation — curated image-output models + optional **Custom** id; `POST /chat/complete` with `modalities`; **Image to Image** uploads a reference and sends multimodal `user` content (text + `image_url`) upstream
- `Video Studio`: native **text-to-video** — async jobs via OpenRouter’s **Videos** API (`POST /videos` → poll → `GET …/content`); duration choices follow each model’s **supported durations** from OpenRouter; requests ask for **model audio** where supported (playback in `<video>`)
- `Audio Studio`: **text-to-speech only** — `POST /audio/speech` proxies OpenRouter’s speech endpoint; playable `<audio>` in the UI (OpenAI-style preset voices such as Alloy, Echo, …)
- Per-studio model memory in `zustand` (chat, image, video presets + custom ids where offered)

## Tech stack

- Frontend: `Next.js` (App Router), `React`, `TypeScript`, `Tailwind CSS`, `shadcn/ui`
- Backend: `FastAPI`, `uvicorn`, `httpx` — proxies OpenRouter **chat completions**, **videos**, and **speech** endpoints
- State and UX: `zustand`, `next-themes`, `sonner` (single global toaster in `app/providers.tsx`)

## Project structure

- `app/` and `src/app/`: route entry points
- `src/features/`: screen-level feature components
- `src/components/`: reusable UI/layout components
- `src/lib/`: API helpers (`chatComplete`, `streaming`, `audioSpeech`, `videoGeneration`) and OpenRouter presets (`openRouterModels.ts`)
- `src/stores/`: application state store
- `backend-fastapi/`: Python API service
- `scripts/clean.mjs`: cache cleanup utility used by build/dev scripts

## Prerequisites

- Node.js `18+`
- npm
- Python `3.10+`

## Environment variables

### Frontend (`.env`)

Copy and edit:

```bash
cp .env.example .env
```

- `NEXT_PUBLIC_API_BASE_URL`: backend URL (default `http://localhost:8000`)

### Backend (`backend-fastapi/.env`)

Copy and edit:

```bash
cp backend-fastapi/.env.example backend-fastapi/.env
```

Important variables:

- `OPENROUTER_API_KEY`: your OpenRouter key (`sk-or-v1-...`)
- `UPSTREAM_API_KEY`: optional legacy alias; used only if `OPENROUTER_API_KEY` is missing
- `UPSTREAM_API_URL`: defaults to `https://openrouter.ai/api/v1/chat/completions`
- `UPSTREAM_MODEL`: fallback model if request omits `model`
- `OPENROUTER_HTTP_REFERER`: optional but recommended by OpenRouter
- `OPENROUTER_APP_NAME`: optional but recommended by OpenRouter
- `IMAGE_STUDIO_SYSTEM_PROMPT`: optional override for image-studio system prompt
- `OPENROUTER_VIDEOS_API_URL`: optional override for video jobs (default `https://openrouter.ai/api/v1/videos`)
- `UPSTREAM_AUDIO_SPEECH_URL`: optional override for TTS (default `https://openrouter.ai/api/v1/audio/speech`)
- `UPSTREAM_AUDIO_SPEECH_MODEL`: optional default speech model slug (backend falls back internally if omitted)
- `FRONTEND_ORIGINS`: allowed CORS origins (comma-separated)
- `ALLOWED_HOSTS`: allowed host headers (comma-separated)

## Quick start (local development)

Install frontend dependencies:

```bash
npm install
```

Create and activate backend virtual env:

```bash
cd backend-fastapi
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cd ..
```

Run app in two terminals:

Terminal A (backend):

```bash
cd backend-fastapi
source .venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

Terminal B (frontend):

```bash
npm run dev
```

Open: `http://localhost:3000`

## OpenRouter model behavior

**Chat**

- Separate model picker; streaming only. Ids should match [OpenRouter models](https://openrouter.ai/models).

**Image Studio**

- Only curated **image-output** presets + **Custom**; `POST /chat/complete` with `modalities`.
- **Image to Image** sends the reference inline; upstream must accept **image input** (some text-only image routers may reject multimodal requests).
- Invalid saved selections are reset to the default image model.

**Video Studio**

- Curated **video-output** presets + **Custom**; jobs use `POST /videos` (not chat completions).
- **Duration** dropdown is built from `supported_durations` in our presets (from OpenRouter’s video models catalog); **Custom** uses a union of those values — the API may still reject some combinations.
- Generation can take **minutes**; the UI polls until the job completes.
- Final file is served from **`GET /videos/{job_id}/content`** (browser never needs your OpenRouter key).

**Audio Studio**

- **TTS only** (no separate “sound FX” mode). Speech model defaults are chosen on the **backend**; optional env overrides above.
- Preset **voices** in the UI map to OpenRouter/OpenAI-style voice names (e.g. `alloy`).

Reference filters:

- [Image models](https://openrouter.ai/models?output_modalities=image)
- [Video models](https://openrouter.ai/models?output_modalities=video)
- [Speech models](https://openrouter.ai/models?output_modalities=speech)

## API endpoints (backend)

- `GET /health`: liveness check
- `POST /chat/stream`: SSE streaming for chat text deltas
- `POST /chat/complete`: non-stream completion (image generation with `modalities`)
- `POST /audio/speech`: TTS audio bytes (OpenRouter speech API proxy)
- `POST /videos`: start an OpenRouter async video job (proxy)
- `GET /videos/{job_id}`: poll job status (proxy)
- `GET /videos/{job_id}/content`: download generated video bytes (proxy)

## Frontend scripts

- `npm run dev`: start Next.js dev server
- `npm run dev:clean`: clear caches, then start dev server
- `npm run clean`: remove Next/cache artifacts only
- `npm run typecheck`: run `tsc --noEmit`
- `npm run build`: production build (runs `prebuild` first)
- `npm run verify`: clean + typecheck + full Next build
- `npm run lint`: ESLint
- `npm run test`: run Vitest once
- `npm run test:watch`: run Vitest in watch mode

## Recommended workflow before pushing

```bash
npm run verify
npm run test
```

This catches most TypeScript/build regressions before opening or updating a PR.

## Troubleshooting

If development crashes with errors like:
- `__webpack_modules__[moduleId] is not a function`
- `Cannot find module './XYZ.js'`
- `SegmentViewNode` or React Client Manifest issues

Use this recovery flow:

1. Stop the dev server.
2. Run `npm run clean` (or `npm run dev:clean`).
3. Restart dev.
4. If still broken, reinstall dependencies (`rm -rf node_modules && npm install`) then run `npm run dev:clean`.

Notes:
- Avoid deleting `.next` while `next dev` is still running.
- Image Studio intentionally uses plain `<img>` for OpenRouter `data:` image URLs for dev stability.
- Video Studio uses `<video src="…/videos/{id}/content">` pointing at **your backend** so auth stays server-side.

## Security and secrets

- Never commit real secrets in `.env` files.
- If a key is exposed, rotate/revoke it immediately.
- Tighten `FRONTEND_ORIGINS` and `ALLOWED_HOSTS` for production.

## Deployment notes

- Frontend and backend can be deployed separately.
- Ensure frontend `NEXT_PUBLIC_API_BASE_URL` points to the deployed backend URL.
- Ensure backend has valid OpenRouter credentials and host/origin allowlists.
