"""Produces a reviewable task outline; it never executes a plan by itself."""
def make_plan(goal: str) -> dict:
    goal = goal.strip()
    if not goal or len(goal) > 4000: raise ValueError('Goal must contain 1–4000 characters')
    return {'goal': goal, 'status': 'awaiting_review', 'steps': [
        {'step': 1, 'action': 'Understand the requested outcome and identify required files or applications.', 'approval': 'not_required'},
        {'step': 2, 'action': 'Inspect the relevant context and prepare a proposed change.', 'approval': 'before_sensitive_actions'},
        {'step': 3, 'action': 'Show the proposed actions and request approval where required.', 'approval': 'required_for_sensitive_actions'},
        {'step': 4, 'action': 'Execute approved actions and verify the result.', 'approval': 'per_action'},
        {'step': 5, 'action': 'Report what changed, what worked and anything unfinished.', 'approval': 'not_required'}
    ]}
