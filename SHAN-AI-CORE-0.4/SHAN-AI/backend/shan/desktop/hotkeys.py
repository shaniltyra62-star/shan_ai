"""Global Ctrl+Space launcher. Requires the optional keyboard package."""
import threading

class HotkeyService:
    def __init__(self, callback):
        self.callback = callback
        self.thread = None

    def start(self):
        def run():
            try:
                import keyboard
                keyboard.add_hotkey("ctrl+space", self.callback, suppress=False, trigger_on_release=True)
                keyboard.wait()
            except Exception as exc:
                print(f"[SHAN hotkey] Could not register Ctrl+Space: {exc}")
        self.thread = threading.Thread(target=run, daemon=True, name="SHAN-Hotkey")
        self.thread.start()
