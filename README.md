# MediaPilot AI

MediaPilot AI is a full-stack app with:
- a `Next.js` frontend for Chat, Image Studio, Video Studio, and Audio Studio
- a `FastAPI` backend that proxies requests to OpenRouter

The project is optimized for local development with strict TypeScript checks and cache-cleaning scripts that reduce common Next.js runtime issues.

## What this app does

- `Chat`: streaming text/multimodal responses through OpenRouter
- `Image Studio`: image generation using OpenRouter models that support image output
- `Video Studio`: native text-to-video jobs via OpenRouter’s **Videos** API (async; real MP4-style playback through the backend)
- `Audio Studio`: text-to-speech via OpenRouter speech API
- Unified model/settings state in the frontend store (`zustand`)

## Tech stack

- Frontend: `Next.js` (App Router), `React`, `TypeScript`, `Tailwind CSS`, `shadcn/ui`
- Backend: `FastAPI`, `uvicorn`, OpenRouter OpenAI-compatible endpoint
- State and UX: `zustand`, `sonner`, componentized studio screens

## Project structure

- `app/` and `src/app/`: route entry points
- `src/features/`: screen-level feature components
- `src/components/`: reusable UI/layout components
- `src/lib/`: API and model helpers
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

- `Chat` has its own model picker for text/multimodal chat models.
- `Image Studio` only lists curated image-output models, plus optional `Custom`.
- Image Studio requests use `POST /chat/complete` with `modalities` so pixel output is explicitly requested.
- If a previously saved Image Studio selection is no longer valid, the app resets it to the default image model automatically.

To find valid image-output model ids, use [OpenRouter image models](https://openrouter.ai/models?output_modalities=image).

For Video Studio, pick models with **video** output: [OpenRouter video models](https://openrouter.ai/models?output_modalities=video).

## API endpoints (backend)

- `GET /health`: liveness check
- `POST /chat/stream`: SSE streaming for chat text deltas
- `POST /chat/complete`: non-stream completion endpoint used for image workflows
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

## Security and secrets

- Never commit real secrets in `.env` files.
- If a key is exposed, rotate/revoke it immediately.
- Tighten `FRONTEND_ORIGINS` and `ALLOWED_HOSTS` for production.

## Deployment notes

- Frontend and backend can be deployed separately.
- Ensure frontend `NEXT_PUBLIC_API_BASE_URL` points to the deployed backend URL.
- Ensure backend has valid OpenRouter credentials and host/origin allowlists.

## License

Add your preferred license in this repository (for example `MIT`) if you plan to publish publicly.
