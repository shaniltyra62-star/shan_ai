from shan.core import memory, planner

def test_plan_is_review_only():
    plan=planner.make_plan('Create a website')
    assert plan['status']=='awaiting_review'
    assert len(plan['steps']) == 5

def test_memory_validation():
    try: memory.save_memory('   ')
    except ValueError: pass
    else: raise AssertionError('blank memory must be rejected')

def test_memory_round_trip(tmp_path, monkeypatch):
    monkeypatch.setattr(memory,'DB_PATH',tmp_path/'test.db')
    item=memory.save_memory('Use dark theme','preference')
    assert item['content']=='Use dark theme'
    assert memory.list_memories()[0]['id']==item['id']
    assert memory.delete_memory(item['id'])
    assert memory.list_memories()==[]
