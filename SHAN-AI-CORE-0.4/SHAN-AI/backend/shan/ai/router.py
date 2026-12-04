"""Local-first AI router with explicit provider selection and graceful fallback."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable
import httpx
from shan.config import settings

@dataclass
class AIResult:
    provider: str
    model: str
    text: str

class AIRouter:
    def __init__(self):
        self.timeout = httpx.Timeout(settings.request_timeout_seconds)

    async def ask(self, prompt: str, provider: str | None = None) -> AIResult:
        if not prompt or not prompt.strip():
            raise ValueError("Prompt cannot be empty")
        choice = (provider or settings.default_provider or "auto").lower()
        routes = {
            "local": [("local", self._local)],
            "ollama": [("local", self._local)],
            "compatible": [("compatible", self._compatible)],
            "openai": [("openai", self._openai)],
            "gemini": [("gemini", self._gemini)],
            "anthropic": [("anthropic", self._anthropic)],
            "auto": [
                ("local", self._local),
                ("compatible", self._compatible),
                ("openai", self._openai),
                ("gemini", self._gemini),
                ("anthropic", self._anthropic),
            ],
        }
        if choice not in routes:
            raise ValueError(f"Unsupported AI provider: {choice}")
        errors: list[str] = []
        for name, call in routes[choice]:
            if not self._configured(name):
                if choice != "auto":
                    raise RuntimeError(f"{name} provider is not configured")
                continue
            try:
                result = await call(prompt)
                if not result.text.strip():
                    raise RuntimeError("Provider returned an empty response")
                return result
            except Exception as exc:
                errors.append(f"{name}: {self._safe_error(exc)}")
                if choice != "auto":
                    raise RuntimeError(errors[-1]) from exc
        detail = "; ".join(errors) if errors else "No providers are configured."
        raise RuntimeError(f"No AI provider could answer. {detail}")

    def _configured(self, name: str) -> bool:
        return {
            "local": bool(settings.local_ai_base_url and settings.local_ai_model),
            "compatible": bool(settings.compatible_api_base_url and settings.compatible_model),
            "openai": bool(settings.openai_api_key),
            "gemini": bool(settings.gemini_api_key),
            "anthropic": bool(settings.anthropic_api_key),
        }[name]

    @staticmethod
    def _safe_error(exc: Exception) -> str:
        # Avoid returning credentials or full request headers to the UI.
        return str(exc)[:350]

    async def _local(self, prompt: str) -> AIResult:
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.post(
                f"{settings.local_ai_base_url.rstrip('/')}/chat/completions",
                json={
                    "model": settings.local_ai_model,
                    "messages": [{"role": "user", "content": prompt}],
                    "stream": False,
                },
            )
            response.raise_for_status()
            data = response.json()
        text = data.get("choices", [{}])[0].get("message", {}).get("content", "")
        return AIResult("local", settings.local_ai_model, text)

    async def _compatible(self, prompt: str) -> AIResult:
        headers = {"Authorization": f"Bearer {settings.compatible_api_key}"} if settings.compatible_api_key else {}
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.post(
                f"{settings.compatible_api_base_url.rstrip('/')}/chat/completions",
                headers=headers,
                json={
                    "model": settings.compatible_model,
                    "messages": [{"role": "user", "content": prompt}],
                    "stream": False,
                },
            )
            response.raise_for_status()
            data = response.json()
        text = data.get("choices", [{}])[0].get("message", {}).get("content", "")
        return AIResult("compatible", settings.compatible_model, text)

    async def _openai(self, prompt: str) -> AIResult:
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.post(
                "https://api.openai.com/v1/responses",
                headers={"Authorization": f"Bearer {settings.openai_api_key}"},
                json={"model": settings.openai_model, "input": prompt},
            )
            response.raise_for_status()
            data = response.json()
        text = "\\n".join(
            item.get("text", "")
            for block in data.get("output", [])
            for item in block.get("content", [])
            if item.get("type") == "output_text"
        )
        return AIResult("openai", settings.openai_model, text)

    async def _gemini(self, prompt: str) -> AIResult:
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent",
                params={"key": settings.gemini_api_key},
                json={"contents": [{"parts": [{"text": prompt}]}]},
            )
            response.raise_for_status()
            data = response.json()
        candidates = data.get("candidates", [])
        parts = candidates[0].get("content", {}).get("parts", []) if candidates else []
        text = "\\n".join(part.get("text", "") for part in parts)
        return AIResult("gemini", settings.gemini_model, text)

    async def _anthropic(self, prompt: str) -> AIResult:
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": settings.anthropic_api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": settings.anthropic_model,
                    "max_tokens": 1800,
                    "messages": [{"role": "user", "content": prompt}],
                },
            )
            response.raise_for_status()
            data = response.json()
        text = "\\n".join(
            item.get("text", "") for item in data.get("content", [])
            if item.get("type") == "text"
        )
        return AIResult("anthropic", settings.anthropic_model, text)

    async def provider_status(self) -> list[dict]:
        rows = [
            {"id": "local", "name": "Ollama / OpenAI-compatible local", "configured": self._configured("local"), "local": True, "model": settings.local_ai_model, "available": None},
            {"id": "compatible", "name": "OpenAI-compatible local gateway", "configured": self._configured("compatible"), "local": True, "model": settings.compatible_model, "available": None},
            {"id": "openai", "name": "OpenAI", "configured": self._configured("openai"), "local": False, "model": settings.openai_model, "available": None},
            {"id": "gemini", "name": "Google Gemini", "configured": self._configured("gemini"), "local": False, "model": settings.gemini_model, "available": None},
            {"id": "anthropic", "name": "Anthropic", "configured": self._configured("anthropic"), "local": False, "model": settings.anthropic_model, "available": None},
        ]
        # Test local connectivity without loading a model.
        if rows[0]["configured"]:
            try:
                async with httpx.AsyncClient(timeout=3) as client:
                    r = await client.get(f"{settings.local_ai_base_url.rsplit('/v1', 1)[0]}/api/tags")
                    rows[0]["available"] = r.status_code == 200
            except Exception:
                rows[0]["available"] = False
        compatible_row = next(row for row in rows if row["id"] == "compatible")
        if compatible_row["configured"]:
            try:
                async with httpx.AsyncClient(timeout=3) as client:
                    r = await client.get(f"{settings.compatible_api_base_url.rstrip('/')}/models")
                    compatible_row["available"] = r.status_code == 200
            except Exception:
                compatible_row["available"] = False
        return rows
