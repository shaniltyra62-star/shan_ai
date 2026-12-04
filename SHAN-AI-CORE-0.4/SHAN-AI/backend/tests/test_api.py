from fastapi.testclient import TestClient
from shan.main import app, authorize, _build_prompt, ChatRequest, ChatTurn
from shan.config import settings
from shan.core import memory

def test_auth_rejects_wrong_token(monkeypatch):
    monkeypatch.setattr(settings, "api_token", "secret-token")
    try:
        authorize("wrong")
    except Exception as exc:
        assert getattr(exc, "status_code", None) == 401
    else:
        raise AssertionError("wrong token must be rejected")

def test_chat_prompt_contains_conversation_and_memory(tmp_path, monkeypatch):
    monkeypatch.setattr(memory, "DB_PATH", tmp_path / "test.db")
    memory.save_memory("Prefers concise answers", "preference")
    prompt = _build_prompt(ChatRequest(messages=[
        ChatTurn(role="user", content="Hello SHAN"),
        ChatTurn(role="assistant", content="Hello."),
        ChatTurn(role="user", content="What do you remember?"),
    ]))
    assert "Hello SHAN" in prompt
    assert "What do you remember?" in prompt
    assert "Prefers concise answers" in prompt
    assert "Never claim" in prompt
