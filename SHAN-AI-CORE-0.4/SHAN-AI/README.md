# SHAN AI — Windows 11 Assistant

This folder (`SHAN-AI-CORE-0.4/SHAN-AI/`) is the project root. It contains the existing React dashboard and local-first Python backend. Do not run setup commands from the repository's outer directory.

## Requirements

- Windows 10/11 (Windows 11 recommended).
- Python 3.11 or newer, with the Python Launcher (`py`) available on `PATH`.
- Node.js 20 or newer, including npm. Use a current Node.js LTS release.
- Internet access for the initial Python/npm package installation.
- Optional: Ollama and a local model for local AI responses. No cloud API keys or paid services are required for the local-only setup.

## Windows quick start

1. Install Python 3.11+ and Node.js 20+ if they are not already installed. Reopen File Explorer/Command Prompt after installation so PATH changes take effect.
2. Open this `SHAN-AI` folder and double-click `start_shan.bat`. It starts the backend and dashboard in separate command windows.
3. On the first backend start, `backend/run_shan.bat` creates `backend/.venv`, installs `backend/requirements.txt`, copies `backend/.env.example` to `backend/.env`, and replaces the example API-token placeholder with a random local token. The populated `.env` is private and must not be shared or committed.
4. The dashboard installs its npm dependencies on first start. The project is standardized on npm. Once `package-lock.json` is available, startup uses `npm ci`; until then, it uses `npm install`.
5. Open `http://127.0.0.1:3000` in your browser. In Settings → Device Connections, paste `SHAN_API_TOKEN` from `backend/.env`.
6. To use local AI, install Ollama separately, start its local service, and run `backend/install_local_model.bat` (or `ollama pull qwen2.5:1.5b`). Ollama and the model are optional setup, not bundled dependencies.

To start services separately, run `backend/run_shan.bat` for the backend and `run_dashboard.bat` for the dashboard. Stop each process by closing its command window or pressing Ctrl+C. Startup scripts do not delete user data.

## Manual/optional setup

- The Vosk speech model is not bundled. To use wake-word voice features, download and extract the expected model into `backend/models/vosk-model-small-en-us-0.15`; otherwise disable voice in your local `backend/.env` with `ENABLE_VOICE=false`.
- Cloud providers are not enabled by this example configuration. Their optional API keys require separate account setup and may incur costs; leave those fields blank to use only local services.
- Keep the API bound to localhost. Do not port-forward or expose port 8765 to the public internet.

## Current milestone

The React dashboard uses the local FastAPI core for chat, provider status, memory, review-only task planning, and system telemetry. Windows automation remains allow-listed and approval-gated. Remote Android calls, secure relay, advanced desktop vision, full Windows UI Automation, robust wake-word packaging, and signed installer features remain out of scope for this Phase 0 setup work.

See `backend/README.md` for backend configuration and API details.

## Tests and checks

From this project root, run backend tests with `cd backend` then `..\.venv\Scripts\python.exe -m pytest -q` (or activate `backend\.venv` and run `python -m pytest -q`). Validate/install backend dependencies with `python -m pip install -r requirements.txt` from `backend/`. For the frontend, run `npm ci` when a lockfile is present, then `npm run lint` and `npm run build` from this folder.
