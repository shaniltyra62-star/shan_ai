"""Transparent system telemetry; never captures keystrokes, passwords or screen contents."""
import platform
import shutil
from pathlib import Path

def snapshot() -> dict:
    result = {
        "os": platform.platform(),
        "computer": platform.node(),
        "python": platform.python_version(),
        "disk": {},
        "processes": [],
        "monitoring_scope": "system metrics and process names only; no keystrokes, screenshots or private window contents",
    }
    try:
        usage = shutil.disk_usage(Path.home())
        result["disk"] = {
            "total_gb": round(usage.total / 1024**3, 1),
            "used_gb": round(usage.used / 1024**3, 1),
            "free_gb": round(usage.free / 1024**3, 1),
        }
    except OSError as exc:
        result["disk_note"] = str(exc)
    try:
        import psutil
        vm = psutil.virtual_memory()
        result["cpu_percent"] = psutil.cpu_percent(interval=0.2)
        result["ram"] = {
            "total_gb": round(vm.total / 1024**3, 1),
            "used_gb": round(vm.used / 1024**3, 1),
            "used_percent": vm.percent,
        }
        processes = []
        for proc in psutil.process_iter(["name", "pid", "memory_info"]):
            try:
                info = proc.info
                processes.append({
                    "name": info.get("name") or "unknown",
                    "pid": info["pid"],
                    "memory_mb": round(info["memory_info"].rss / 1024**2, 1) if info.get("memory_info") else None,
                })
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                continue
        result["processes"] = sorted(
            processes, key=lambda item: item["memory_mb"] or 0, reverse=True
        )[:40]
    except ImportError:
        result["monitoring_note"] = "Install psutil to enable CPU, RAM and process telemetry."
    except Exception as exc:
        result["monitoring_note"] = str(exc)
    return result
