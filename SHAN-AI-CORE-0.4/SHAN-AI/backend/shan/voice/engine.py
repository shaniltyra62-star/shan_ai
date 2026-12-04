"""Optional local voice engine. Uses Vosk + sounddevice for local wake-word/STT and pyttsx3 for TTS."""
from __future__ import annotations
import json, queue, threading
from pathlib import Path
from typing import Callable

class VoiceEngine:
    def __init__(self, command_callback: Callable[[str], None], model_path: str | None = None):
        self.command_callback = command_callback
        import os
        self.model_path = Path(model_path or os.getenv("SHAN_VOSK_MODEL", "models/vosk-model-small-en-us-0.15"))
        self._stop = threading.Event()
        self._thread = None
        self._tts_lock = threading.Lock()

    def speak(self, text: str) -> None:
        try:
            import pyttsx3
            with self._tts_lock:
                engine = pyttsx3.init()
                engine.setProperty("rate", 178)
                engine.say(text[:1500])
                engine.runAndWait()
                engine.stop()
        except Exception as exc:
            print(f"[SHAN TTS unavailable] {exc}")

    def start(self) -> bool:
        if self._thread and self._thread.is_alive():
            return True
        if not self.model_path.exists():
            print(f"[SHAN voice] Vosk model not found: {self.model_path}. Voice wake word disabled; Ctrl+Space remains available.")
            return False
        self._stop.clear()
        self._thread = threading.Thread(target=self._listen_loop, daemon=True, name="SHAN-Voice")
        self._thread.start()
        return True

    def stop(self):
        self._stop.set()

    def _listen_loop(self):
        try:
            import sounddevice as sd
            from vosk import Model, KaldiRecognizer
            model = Model(str(self.model_path))
            recognizer = KaldiRecognizer(model, 16000)
            audio_queue: queue.Queue[bytes] = queue.Queue(maxsize=30)
            def callback(indata, frames, time_info, status):
                if not self._stop.is_set():
                    try: audio_queue.put_nowait(bytes(indata))
                    except queue.Full: pass
            print('[SHAN voice] Listening locally for "Hey SHAN".')
            with sd.RawInputStream(samplerate=16000, blocksize=8000, dtype="int16", channels=1, callback=callback):
                awake = False
                while not self._stop.is_set():
                    try: data = audio_queue.get(timeout=0.5)
                    except queue.Empty: continue
                    if recognizer.AcceptWaveform(data):
                        result = json.loads(recognizer.Result()).get("text", "").lower().strip()
                        if not result: continue
                        if not awake and ("hey shan" in result or "hey sean" in result or "hey chan" in result):
                            import re
                            remainder = re.sub(r".*?hey (?:shan|sean|chan)[, ]*", "", result, count=1).strip()
                            if remainder:
                                self.command_callback(remainder)
                                awake = False
                            else:
                                awake = True
                                self.speak("I'm listening.")
                            recognizer.Reset()
                        elif awake:
                            self.command_callback(result)
                            awake = False
                            recognizer.Reset()
        except Exception as exc:
            print(f"[SHAN voice] Listener stopped: {exc}")
