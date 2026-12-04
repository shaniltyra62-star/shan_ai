from enum import Enum

class Risk(str, Enum):
    SAFE = "safe"
    CONFIRM = "confirm"
    BLOCKED = "blocked"

# The starter deliberately exposes a small allow-list, not arbitrary shell execution.
TOOL_POLICIES = {
    "get_system_status": Risk.SAFE,
    "open_application": Risk.CONFIRM,
    "open_website": Risk.SAFE,
    "create_text_file": Risk.CONFIRM,
    "press_key": Risk.CONFIRM,
    "type_text": Risk.CONFIRM,
    "click_position": Risk.CONFIRM,
}

BLOCKED_CAPABILITIES = {
    "arbitrary_shell", "credential_dumping", "security_disabling",
    "stealth_persistence", "unattended_message_sending",
}

def risk_for(tool_name: str) -> Risk:
    return TOOL_POLICIES.get(tool_name, Risk.BLOCKED)
