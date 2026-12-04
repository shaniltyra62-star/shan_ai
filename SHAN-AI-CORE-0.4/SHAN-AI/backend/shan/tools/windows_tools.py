"""Constrained Windows tools. No arbitrary shell or hidden persistence."""
import platform
import webbrowser
from pathlib import Path
from urllib.parse import urlparse

ALLOWED_APPS = {
    "notepad": ["notepad.exe"],
    "calculator": ["calc.exe"],
    "paint": ["mspaint.exe"],
    "explorer": ["explorer.exe"],
    "edge": ["msedge.exe"],
    "chrome": ["chrome.exe"],
}

def system_status() -> dict:
    return {"os": platform.platform(), "computer": platform.node(), "python": platform.python_version()}

def open_website(url: str) -> dict:
    parsed = urlparse(url.strip())
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise ValueError("Only valid http:// and https:// websites are allowed")
    webbrowser.open(url)
    return {"opened": url}

def open_application(name: str) -> dict:
    if platform.system() != "Windows":
        raise RuntimeError("This tool is available on Windows only")
    key = name.lower().strip()
    if key not in ALLOWED_APPS:
        raise ValueError("Application is not on SHAN's approved app list")
    import subprocess
    subprocess.Popen(ALLOWED_APPS[key], shell=False)
    return {"launched": key}

def create_text_file(filename: str, content: str) -> dict:
    if len(content) > 100_000:
        raise ValueError("File content is limited to 100 KB")
    base = Path.home() / "Documents" / "SHAN-Created"
    base.mkdir(parents=True, exist_ok=True)
    safe_name = Path(filename).name.strip()
    if not safe_name or safe_name in {".", ".."}:
        raise ValueError("Invalid filename")
    target = base / safe_name
    # Do not silently overwrite a user's existing file.
    if target.exists():
        raise FileExistsError(f"{safe_name} already exists; choose another filename")
    target.write_text(content, encoding="utf-8")
    return {"created": str(target)}
