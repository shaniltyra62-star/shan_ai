"""Constrained Windows UI automation. Consequential input is approval-gated by the API."""
import platform


def _require_windows():
    if platform.system() != "Windows":
        raise RuntimeError("Computer control is available only on Windows 10/11")


def press_key(key: str) -> dict:
    _require_windows()
    allowed = {"enter", "esc", "tab", "space", "up", "down", "left", "right", "home", "end", "ctrl+l", "ctrl+t", "ctrl+w", "ctrl+c", "ctrl+v", "ctrl+a", "alt+tab", "win"}
    normalized = key.strip().lower()
    if normalized not in allowed:
        raise ValueError(f"Shortcut not allow-listed: {normalized}")
    import pyautogui
    pyautogui.press(normalized.split("+")[-1]) if "+" not in normalized else pyautogui.hotkey(*normalized.split("+"))
    return {"pressed": normalized}


def type_text(text: str) -> dict:
    _require_windows()
    if len(text) > 2000:
        raise ValueError("Text input is limited to 2,000 characters per action")
    import pyautogui
    pyautogui.write(text, interval=0.015)
    return {"typed_characters": len(text)}


def click_position(x: int, y: int) -> dict:
    _require_windows()
    if not (0 <= x <= 10000 and 0 <= y <= 10000):
        raise ValueError("Coordinates outside permitted range")
    import pyautogui
    screen_w, screen_h = pyautogui.size()
    if x >= screen_w or y >= screen_h:
        raise ValueError("Coordinates are outside the current screen")
    pyautogui.click(x, y)
    return {"clicked": {"x": x, "y": y}}
