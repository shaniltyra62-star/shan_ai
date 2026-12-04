# SHAN AI — Windows 11 Assistant

This package combines the existing SHAN dashboard with the local-first SHAN Core backend.

## Start

1. Extract the entire `SHAN-AI` folder to your Windows PC.
2. Run `start_shan.bat`.
3. Wait for the backend window to finish installing Python packages.
4. Wait for the dashboard window to install Node dependencies and start.
5. Open `http://127.0.0.1:3000`.
6. Open Settings → Device Connections.
7. Paste the `SHAN_API_TOKEN` value from `backend/.env` into the token field.
8. Install Ollama from https://ollama.com/download, then run `ollama pull qwen2.5:1.5b` in a separate terminal for local AI.

The dashboard and API are both bound to localhost. Do not port-forward the API or expose it to the public internet.

## Current milestone

The React dashboard now uses the local FastAPI core for chat, provider status, memory, task planning and system telemetry. Local AI is the default route; optional cloud providers need their own API keys in `backend/.env`.

Windows automation remains allow-listed and approval-gated. Remote Android calls, secure relay, advanced desktop vision, full Windows UI Automation, robust wake-word packaging, and signed installers are not yet implemented. The dashboard intentionally labels disconnected agents rather than claiming actions were performed.

See `backend/README.md` for backend configuration and API details.
