"""Small, explicit voice-command dispatcher; unknown requests go to the AI chat endpoint."""
import re, webbrowser
from shan.tools import windows_tools

class CommandDispatcher:
    def __init__(self, speak, ask_ai=None): self.speak = speak; self.ask_ai = ask_ai
    def handle(self, phrase: str):
        text = phrase.strip()
        low = text.lower()
        try:
            if low in {"status", "system status", "how are you"}:
                result = windows_tools.system_status()
                self.speak(f"Your computer is running {result['os']}. SHAN is online.")
                return
            match = re.fullmatch(r"open (notepad|calculator|paint|explorer|file explorer|chrome|edge)", low)
            if match:
                name = match.group(1).replace("file explorer", "explorer")
                self.speak(f"Opening {name} requires your confirmation in the SHAN dashboard. I have not launched it yet.")
                return
            match = re.fullmatch(r"search (?:the web for )?(.+)", text, re.I)
            if match:
                from urllib.parse import quote_plus
                url = "https://www.google.com/search?q=" + quote_plus(match.group(1))
                webbrowser.open(url)
                self.speak("I opened the search results.")
                return
            if self.ask_ai: self.ask_ai(text)
            else: self.speak("I heard you. Configure an AI provider to answer that request.")
        except Exception as exc:
            self.speak(f"I couldn't complete that action: {exc}")
