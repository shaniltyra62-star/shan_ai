# SHAN build status — Core 0.4

## Implemented in this package
- React command-centre dashboard retained and connected to the local FastAPI core.
- Local-first provider router: Ollama, optional OpenAI-compatible endpoint, OpenAI, Gemini and Anthropic.
- Corrected model identifiers and made Qwen 2.5 1.5B the local default.
- Multi-turn prompt assembly and persistent SQLite conversation history.
- User-approved memory persisted to SQLite when the dashboard token is configured.
- AI-generated review-only task plans; the plan endpoint never executes tasks.
- Authenticated local API with constant-time token comparison and localhost binding.
- Live CPU, RAM, disk and process telemetry exposed to the dashboard.
- Existing allow-listed Windows tools retained with confirmation gates.
- Removed seeded fake tasks, memories, devices, notifications and activity samples.
- First-run launch scripts generate a local API token and start backend/dashboard separately.

## Verification performed in this environment
- Python compilation: passed.
- Backend unit tests: 8 passed.
- FastAPI smoke test: health endpoint passed, unauthenticated telemetry rejected, authenticated telemetry passed.
- TypeScript/TSX syntax parse: 20 files parsed with zero syntax diagnostics.

## Not yet verified / not yet implemented
- Full Vite production build: npm dependency installation timed out in this build environment, so the browser bundle has not been compiled here.
- Windows 11 hardware testing: this environment is not the user's Windows PC.
- Native Windows desktop agent and broad UI Automation.
- Always-on wake-word model installation and microphone testing.
- Secure Android pairing, remote voice sessions and live desktop view.
- Windows background-service installer and Android APK.
- Grounded web research currently requires an optional Gemini API key; free local browser research is a later milestone.

Do not treat this milestone as the finished JARVIS system. Continue development from this codebase and verify each feature on the target Windows machine.
