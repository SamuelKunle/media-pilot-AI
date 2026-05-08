# FastAPI Backend

## Setup

```bash
cd backend-fastapi
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Required env vars:

- `OPENROUTER_API_KEY` (optional alias: `UPSTREAM_API_KEY`)
- `UPSTREAM_API_URL` (optional)
- `UPSTREAM_MODEL` (optional)
- `FRONTEND_ORIGINS` (optional, comma-separated; default `http://localhost:3000`)
- `ALLOWED_HOSTS` (optional, comma-separated; default `localhost,127.0.0.1`)

## Routes

- `GET /health` — liveness  
- `POST /chat/stream` — SSE streaming (text deltas)  
- `POST /chat/complete` — JSON completion for **OpenRouter native image generation** (`modalities: ["image"]` or `["image","text"]`)  

## Run locally

```bash
cd backend-fastapi
source .venv/bin/activate
uvicorn app.main:app --reload --port 8000
```
