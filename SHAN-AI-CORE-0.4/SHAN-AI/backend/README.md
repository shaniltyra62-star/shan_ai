# SHAN AI — Core 0.4

SHAN is a local-first Windows 11 assistant foundation. The React dashboard is at the project root; this folder contains the authenticated Python service that powers AI chat, memory, review-only planning, telemetry and approved Windows tools.

## What is live in this milestone

- Local-first AI routing through Ollama, with optional OpenAI, Gemini and Anthropic adapters.
- Multi-turn conversation context and user-approved persistent SQLite memory.
- Provider status endpoint and AI-generated review-only task plans.
- Authenticated FastAPI API bound to `127.0.0.1` only.
- System telemetry: OS, CPU, RAM, disk and process names/memory usage (when `psutil` is installed).
- Allow-listed Windows tools with approval checks.
- Activity audit log in `data/audit.jsonl`.
- Optional local Vosk wake-word engine and Windows TTS scaffolding.
- Dashboard API connection configured through Settings > Device Connections.

Monitoring does not capture keystrokes, passwords, screenshots or private window contents. Future screen-context monitoring must have a visible indicator and pause control.

## Requirements

- Windows 11 and Python 3.11+.
- Optional Ollama for free local AI. For a PC with 8 GB RAM, start with `qwen2.5:1.5b`.
- Optional Vosk model in `models/vosk-model-small-en-us-0.15` for wake-word listening.
- Optional cloud API keys. They are not required for the local-only setup.

## Start the backend

1. Open this folder in File Explorer.
2. Double-click `run_shan.bat`.
3. On first run it creates `.venv`, installs Python dependencies, and generates a private API token in `.env`.
4. Install Ollama from https://ollama.com/download if you want local AI.
5. Run `ollama pull qwen2.5:1.5b` in a second terminal.
6. Start the React dashboard from the project root using `npm install` once, then `npm run dev`.
7. Open the dashboard shown in the terminal (normally http://127.0.0.1:3000).
8. Copy `SHAN_API_TOKEN` from `backend/.env` into Settings > Device Connections.

## Optional wake-word setup

Voice activation is enabled in the sample configuration, but the Vosk model is not bundled. Download the small English model `vosk-model-small-en-us-0.15` from the official Vosk model page, extract it to `backend/models/vosk-model-small-en-us-0.15`, then restart SHAN. Windows microphone permissions must be enabled. If the model is absent, SHAN logs that wake-word listening is unavailable; the dashboard remains usable.

## API

All `/v1/*` endpoints require `X-SHAN-TOKEN`.
- `GET /health`
- `GET /v1/providers`
- `GET /v1/system/snapshot`
- `POST /v1/chat`
- `GET /v1/chat/history`
- `GET/POST /v1/memory`, `DELETE /v1/memory/{id}`
- `POST /v1/tasks/plan` (AI-generated plan; never executes it)
- `POST /v1/tools/execute` (allow-listed tools only; sensitive tools require `approved: true`)
- `POST /v1/research` (grounded web search/URL context requires an optional Gemini API key)

## Security and limitations

- Never expose port 8765 directly to the public internet. A secure authenticated relay and device pairing must be implemented before phone access.
- The API token is private. Do not put it in screenshots or send it to anyone.
- This is not yet the finished JARVIS system. Native always-on voice, full UI Automation, Android voice sessions, secure remote relay, screen streaming and installer packaging remain future milestones.
- Computer actions require an unlocked interactive Windows session and explicit approval for sensitive operations.

## Tests

From this folder run `python -m pytest -q`.
