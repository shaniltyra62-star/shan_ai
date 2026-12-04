import React, { useState } from 'react';
import { Check, Plus, Search, ShieldAlert, X } from 'lucide-react';
import { useShan } from '../context/ShanContext';
import { TaskItem, TaskStatus } from '../types/shan';

type TaskFilter = 'all' | TaskStatus | 'approvals';

export const TaskManagerPage: React.FC = () => {
  const { tasks, addTask, updateTask, resolveApproval } = useShan();

  const [filter, setFilter] = useState<TaskFilter>('all');
  const [search, setSearch] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState<string>(tasks[0]?.id || '');
  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<TaskItem['category']>('AI Synthesis');
  const [newRequiresApproval, setNewRequiresApproval] = useState(false);

  const counts = {
    all: tasks.length,
    running: tasks.filter((t) => t.status === 'running').length,
    pending: tasks.filter((t) => t.status === 'pending').length,
    completed: tasks.filter((t) => t.status === 'completed').length,
    failed: tasks.filter((t) => t.status === 'failed').length,
    approvals: tasks.filter((t) => t.approvalStatus === 'pending').length,
  };

  const filteredTasks = tasks.filter((t) => {
    const matchesFilter =
      filter === 'all'
        ? true
        : filter === 'approvals'
          ? t.requiresApproval
          : t.status === filter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) || filteredTasks[0] || null;

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created = addTask({
      title: newTitle.trim(),
      description: newDesc.trim() || 'Operator-created command task.',
      category: newCategory,
      status: newRequiresApproval ? 'pending' : 'running',
      progress: newRequiresApproval ? 0 : 25,
      requiresApproval: newRequiresApproval,
      approvalStatus: newRequiresApproval ? 'pending' : undefined,
      isSimulated: false,
    });
    setSelectedTaskId(created.id);
    setNewTitle('');
    setNewDesc('');
    setShowNewForm(false);
  };

  const statusColor = (status: TaskStatus) => {
    switch (status) {
      case 'completed':
        return 'text-emerald-400';
      case 'running':
        return 'text-cyan-300';
      case 'failed':
        return 'text-rose-400';
      default:
        return 'text-amber-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <section className="shan-surface rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'running', label: `Current (${counts.running})` },
              { id: 'pending', label: `Pending (${counts.pending})` },
              { id: 'completed', label: `Completed (${counts.completed})` },
              { id: 'failed', label: `Failed (${counts.failed})` },
              { id: 'approvals', label: `Approvals (${counts.approvals})` },
            ] as Array<{ id: TaskFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab.id
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/35'
                  : 'bg-[#040814] text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter tasks..."
              className="h-9 pl-8 pr-3 rounded-lg bg-[#040814] border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowNewForm((s) => !s)}
            className="h-9 px-4 rounded-lg bg-cyan-500 text-slate-950 text-xs font-medium hover:bg-cyan-400 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Task</span>
          </button>
        </div>
      </section>

      {/* New Task Composer */}
      {showNewForm && (
        <form onSubmit={handleCreateTask} className="shan-surface-elevated rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-white">Create Task Entry</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Task title"
              className="h-10 px-3.5 rounded-lg bg-[#040814] border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-400"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as TaskItem['category'])}
              className="h-10 px-3 rounded-lg bg-[#040814] border border-slate-800 text-xs text-slate-200"
            >
              <option value="AI Synthesis">AI Synthesis</option>
              <option value="Web Research">Web Research</option>
              <option value="Windows Agent">Windows Agent</option>
              <option value="Android Bridge">Android Bridge</option>
              <option value="Automation">Automation</option>
            </select>
          </div>
          <textarea
            rows={2}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Operational parameters or objective..."
            className="w-full p-3.5 rounded-lg bg-[#040814] border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-400"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={newRequiresApproval}
                onChange={(e) => setNewRequiresApproval(e.target.checked)}
                className="accent-cyan-400 w-4 h-4"
              />
              <span>Require operator approval before execution</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="px-4 py-2 rounded-lg text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 text-xs font-medium hover:bg-cyan-400 cursor-pointer"
              >
                Create Task
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Task List + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 shan-surface rounded-2xl p-5 space-y-3">
          {filteredTasks.length === 0 ? (
            <p className="text-sm text-slate-500 py-10 text-center">No tasks match the current filter.</p>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {filteredTasks.map((task) => {
                const isSelected = selectedTask?.id === task.id;
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => setSelectedTaskId(task.id)}
                    className={`w-full text-left py-4 px-3 rounded-xl transition-colors cursor-pointer ${
                      isSelected ? 'bg-cyan-500/10' : 'hover:bg-slate-900/45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="text-sm font-medium text-white truncate">{task.title}</div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span>{task.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`capitalize ${statusColor(task.status)}`}>{task.status}</span>
                          {task.isSimulated && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-300">Simulated Sample</span>
                            </>
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-mono text-cyan-300 tabular-nums shrink-0">
                        {task.progress}%
                      </span>
                    </div>
                    <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          task.status === 'failed'
                            ? 'bg-rose-500'
                            : task.status === 'completed'
                              ? 'bg-emerald-400'
                              : 'bg-cyan-400'
                        }`}
                        style={{ width: `${task.progress}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Task Detail Inspector */}
        <aside className="lg:col-span-5 shan-surface rounded-2xl p-6 space-y-5">
          {!selectedTask ? (
            <p className="text-sm text-slate-500 py-10 text-center">Select a task to view details.</p>
          ) : (
            <>
              <div className="space-y-1.5 border-b border-slate-800/80 pb-4">
                <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                  <span>{selectedTask.category}</span>
                  <span className={`capitalize ${statusColor(selectedTask.status)}`}>
                    {selectedTask.status}
                  </span>
                </div>
                <h3 className="font-display text-lg font-semibold text-white">
                  {selectedTask.title}
                </h3>
                {selectedTask.isSimulated && (
                  <p className="text-xs text-amber-300">
                    Simulated Sample Entry for Phase 1 Workflow Demonstration
                  </p>
                )}
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-400 block mb-1">Description</span>
                  <p className="text-slate-200 leading-relaxed">{selectedTask.description}</p>
                </div>

                {selectedTask.targetDevice && (
                  <div className="flex justify-between py-2 border-t border-slate-800/60">
                    <span className="text-slate-400">Target Node</span>
                    <span className="font-mono text-cyan-200">{selectedTask.targetDevice}</span>
                  </div>
                )}

                <div className="flex justify-between py-2 border-t border-slate-800/60">
                  <span className="text-slate-400">Progress</span>
                  <span className="font-mono text-cyan-300 tabular-nums">{selectedTask.progress}%</span>
                </div>

                <div className="flex justify-between py-2 border-t border-slate-800/60">
                  <span className="text-slate-400">Updated</span>
                  <span className="font-mono text-slate-300 tabular-nums">
                    {new Date(selectedTask.updatedAt).toLocaleString()}
                  </span>
                </div>

                {selectedTask.output && (
                  <div className="p-3 rounded-xl bg-[#040814] border border-slate-800 font-mono text-xs text-slate-300">
                    {selectedTask.output}
                  </div>
                )}
              </div>

              {selectedTask.requiresApproval && selectedTask.approvalStatus === 'pending' && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-amber-200">
                    <ShieldAlert className="w-4 h-4 text-amber-400" />
                    <span>Approval Required</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => resolveApproval(selectedTask.id, 'approved')}
                      className="flex-1 py-2 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-xs font-medium text-emerald-200 hover:bg-emerald-500/30 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => resolveApproval(selectedTask.id, 'rejected')}
                      className="flex-1 py-2 rounded-lg bg-rose-500/20 border border-rose-500/40 text-xs font-medium text-rose-200 hover:bg-rose-500/30 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Deny</span>
                    </button>
                  </div>
                </div>
              )}

              {selectedTask.status === 'running' && (
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateTask(selectedTask.id, {
                        status: 'completed',
                        progress: 100,
                        output: 'Marked complete by operator.',
                      })
                    }
                    className="flex-1 py-2 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                  >
                    Mark Completed
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateTask(selectedTask.id, {
                        status: 'failed',
                        output: 'Halted by operator.',
                      })
                    }
                    className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 hover:text-rose-300 cursor-pointer"
                  >
                    Halt
                  </button>
                </div>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  );
};
