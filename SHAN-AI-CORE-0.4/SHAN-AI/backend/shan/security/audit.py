import json
from datetime import datetime, timezone
from pathlib import Path

AUDIT_PATH = Path("data/audit.jsonl")

def record(event: str, details: dict) -> None:
    AUDIT_PATH.parent.mkdir(parents=True, exist_ok=True)
    row = {"time": datetime.now(timezone.utc).isoformat(), "event": event, "details": details}
    with AUDIT_PATH.open("a", encoding="utf-8") as f:
        f.write(json.dumps(row, ensure_ascii=False) + "\n")
