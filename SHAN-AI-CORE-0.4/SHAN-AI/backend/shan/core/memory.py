"""Persistent local-only SQLite memory and conversation history."""
import sqlite3
from pathlib import Path
from datetime import datetime, timezone
from shan.config import PROJECT_ROOT

DB_PATH = PROJECT_ROOT / "data" / "shan.db"

def connect():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(DB_PATH, timeout=10)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA journal_mode=WAL")
    db.execute("PRAGMA foreign_keys=ON")
    db.execute("""CREATE TABLE IF NOT EXISTS memories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT NOT NULL DEFAULT 'note',
        content TEXT NOT NULL,
        created_at TEXT NOT NULL
    )""")
    db.execute("""CREATE TABLE IF NOT EXISTS conversations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        role TEXT NOT NULL CHECK(role IN ('user','assistant')),
        content TEXT NOT NULL,
        provider TEXT,
        created_at TEXT NOT NULL
    )""")
    return db

def _now():
    return datetime.now(timezone.utc).isoformat()

def save_memory(content: str, category: str = "note") -> dict:
    content = content.strip()
    if not content or len(content) > 4000:
        raise ValueError("Memory must contain 1–4000 characters")
    category = (category or "note").strip()[:40]
    with connect() as db:
        cur = db.execute(
            "INSERT INTO memories(category,content,created_at) VALUES(?,?,?)",
            (category, content, _now()),
        )
        return {"id": cur.lastrowid, "category": category, "content": content}

def list_memories(limit: int = 50) -> list:
    with connect() as db:
        return [dict(row) for row in db.execute(
            "SELECT * FROM memories ORDER BY id DESC LIMIT ?",
            (max(1, min(limit, 100)),),
        )]

def delete_memory(memory_id: int) -> bool:
    with connect() as db:
        cur = db.execute("DELETE FROM memories WHERE id=?", (memory_id,))
        return cur.rowcount > 0

def save_message(role: str, content: str, provider: str | None = None):
    if role not in {"user", "assistant"}:
        raise ValueError("Unsupported conversation role")
    with connect() as db:
        db.execute(
            "INSERT INTO conversations(role,content,provider,created_at) VALUES(?,?,?,?)",
            (role, content[:12000], provider, _now()),
        )

def recent_messages(limit: int = 20) -> list:
    with connect() as db:
        rows = db.execute(
            "SELECT role,content,provider,created_at FROM conversations ORDER BY id DESC LIMIT ?",
            (max(1, min(limit, 50)),),
        ).fetchall()
        return [dict(row) for row in reversed(rows)]

def approved_context(limit: int = 12) -> list[str]:
    # All stored memories are explicitly added by the user through the memory API.
    return [row["content"] for row in list_memories(limit)]
