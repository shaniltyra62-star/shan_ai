from shan.security.policy import risk_for, Risk

def test_known_safe_tool(): assert risk_for("get_system_status") == Risk.SAFE
def test_sensitive_tool_requires_confirmation(): assert risk_for("open_application") == Risk.CONFIRM
def test_unknown_tool_is_blocked(): assert risk_for("run_any_command") == Risk.BLOCKED
