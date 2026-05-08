# MediaPilot AI

Next.js frontend + FastAPI backend for MediaPilot AI (chat, image, video, and audio studio UI).

## Stack

- Frontend: Next.js (React, TypeScript, Tailwind, shadcn/ui)
- Backend: FastAPI (streaming `/chat/stream`, OpenRouter-compatible by default)

## Prerequisites

- Node.js 18+
- Python 3.10+

## 1) Frontend setup

```bash
npm install
cp .env.example .env
```

Edit `.env` values:

- `NEXT_PUBLIC_API_BASE_URL` (default `http://localhost:8000`)

## 2) Backend setup

```bash
cd backend-fastapi
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Edit `backend-fastapi/.env`:

- `OPENROUTER_API_KEY` — your OpenRouter key (`sk-or-v1-...`) — **`UPSTREAM_API_KEY` is still read as an alias** if unset
- `UPSTREAM_API_URL` — defaults to `https://openrouter.ai/api/v1/chat/completions`
- `UPSTREAM_MODEL` — server default if a client ever omits `model` (the app sends the user’s choice)
- `OPENROUTER_HTTP_REFERER` / `OPENROUTER_APP_NAME` — optional; OpenRouter recommends setting these
- `IMAGE_STUDIO_SYSTEM_PROMPT` — optional override for Image Studio’s system message

In the UI, **Chat** and **Image Studio** each have their own OpenRouter model picker:

- **Chat** uses **text/multimodal** models (streaming only).
- **Image Studio** lists only **image-output** models (Gemini Flash Image, FLUX.2, Riverflow, etc.), plus optional **Custom** for another catalog id — every run uses `POST /chat/complete` with `modalities` so pixels are requested (not plain chat).

Video/Audio studios still use your **saved Chat model**. Model ids must exist on [openrouter.ai/models](https://openrouter.ai/models).

## 3) Run locally (two terminals)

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

## Build verification

```bash
npm run build
```

Every **`npm run build`** runs **`prebuild`**, which deletes **`.next`** (and **`node_modules/.cache`**) before compiling. That avoids stale webpack chunks after dependency upgrades.

### Frontend scripts (solid workflow)

| Script | Purpose |
|--------|--------|
| `npm run dev` | Normal local dev |
| `npm run dev:clean` | Clear caches, then **`next dev`** (use after upgrades or weird UI/runtime errors) |
| `npm run clean` | Only remove caches |
| `npm run typecheck` | **`tsc --noEmit`** (strict TS without a full Next build) |
| `npm run verify` | Clean + **typecheck** + **`next build`** (full gate before merges) |

**If you see** `__webpack_modules__[moduleId] is not a function`**,** `Cannot find module './XYZ.js'`**,** or **`SegmentViewNode` / React Client Manifest** errors in dev**, that is almost always a **stale or corrupt `.next` cache** (sometimes triggered by Next’s devtools + HMR).

1. Stop **`npm run dev`** (Ctrl+C).  
2. Run **`npm run clean`** (or **`npm run dev:clean`** to clean and start fresh).  
3. If it still breaks: **`rm -rf node_modules && npm install`** once, then **`npm run dev:clean`** again.

Image Studio renders OpenRouter **`data:`** image URLs with a plain `<img>` to avoid brittle `next/image` dev chunks.

**Avoid** deleting `.next` only while the dev server is still running — always stop dev first.

- **Fonts** load through **`next/font`** (`app/layout.tsx`), not `@import` in CSS, so typography stays consistent across dev/prod builds.

## Security notes

- Keep real secrets only in local `.env` files; never commit them.
- If a key was previously committed, rotate/revoke it from the provider dashboard.
- Restrict backend CORS/hosts in `backend-fastapi/.env` for production.
