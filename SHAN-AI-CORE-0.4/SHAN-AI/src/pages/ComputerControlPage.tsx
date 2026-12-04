import React, { useState } from 'react';
import {
  AlertTriangle,
  AppWindow,
  Check,
  FolderOpen,
  Globe,
  Keyboard,
  Layers,
  Play,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import { useShan } from '../context/ShanContext';
import { shanApi } from '../services/shanApi';

type ControlSection =
  | 'apps'
  | 'windows'
  | 'shortcuts'
  | 'files'
  | 'browser'
  | 'execution'
  | 'approvals';

const SAMPLE_APPS = [
  { name: 'Visual Studio Code', path: 'Code.exe', category: 'Development' },
  { name: 'Windows Terminal', path: 'wt.exe', category: 'System' },
  { name: 'Microsoft Edge', path: 'msedge.exe', category: 'Browser' },
  { name: 'File Explorer', path: 'explorer.exe', category: 'System' },
  { name: 'Task Manager', path: 'taskmgr.exe', category: 'Diagnostics' },
  { name: 'PowerShell 7', path: 'pwsh.exe', category: 'Automation' },
];

const WINDOW_ACTIONS = [
  'Snap Active Window Left (50%)',
  'Snap Active Window Right (50%)',
  'Maximize Primary Workspace',
  'Minimize Background Applications',
  'Switch Virtual Desktop Next',
  'Tile Two Most Recent Windows',
];

const SHORTCUT_MACROS = [
  { label: 'Command Palette', keys: 'CTRL + SHIFT + P' },
  { label: 'Clipboard History', keys: 'WIN + V' },
  { label: 'Lock Workstation', keys: 'WIN + L' },
  { label: 'Quick Settings', keys: 'WIN + A' },
  { label: 'Screenshot Region', keys: 'WIN + SHIFT + S' },
  { label: 'Show Desktop', keys: 'WIN + D' },
];

const SAMPLE_FOLDERS = [
  { label: 'User Workspace', path: 'C:\\Users\\Shan\\Projects', note: 'Simulated Sample' },
  { label: 'Documents Archive', path: 'C:\\Users\\Shan\\Documents', note: 'Simulated Sample' },
  { label: 'Downloads Staging', path: 'C:\\Users\\Shan\\Downloads', note: 'Simulated Sample' },
];

export const ComputerControlPage: React.FC = () => {
  const { devices, tasks, addTask, resolveApproval, logActivity, setActivePage } = useShan();

  const [section, setSection] = useState<ControlSection>('apps');
  const [dispatchNotice, setDispatchNotice] = useState<{
    command: string;
    reason: string;
  } | null>(null);
  const [browserUrl, setBrowserUrl] = useState('https://docs.python.org');
  const [customScript, setCustomScript] = useState('Get-Process | Sort-Object CPU -Descending | Select-Object -First 5');

  const windowsNode = devices.find((d) => d.platform === 'windows11');
  const isConnected = windowsNode && windowsNode.status !== 'disconnected';
  const approvalTasks = tasks.filter((t) => t.requiresApproval);

  const attemptOsAction = async (actionLabel: string) => {
    const res = await shanApi.dispatchAgentAction('windows11', actionLabel);
    setDispatchNotice({
      command: res.queuedCommand,
      reason: res.reason,
    });
    logActivity(
      'connection',
      'OS Action Blocked (Agent Offline)',
      `Did not execute "${actionLabel}" because Windows 11 Agent is disconnected.`,
      'warning'
    );
  };

  const queueForAgent = (commandLabel: string) => {
    addTask({
      title: `Desktop Command: ${commandLabel}`,
      description: 'Queued from Computer Control while Windows 11 Desktop Agent is disconnected.',
      category: 'Windows Agent',
      status: 'pending',
      progress: 0,
      requiresApproval: true,
      approvalStatus: 'pending',
      targetDevice: windowsNode?.name || 'Primary Workstation',
      output: 'Awaiting Windows 11 Desktop Agent connection.',
    });
    setDispatchNotice(null);
  };

  const sections: Array<{ id: ControlSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'apps', label: 'App Launcher', icon: AppWindow },
    { id: 'windows', label: 'Window Management', icon: Layers },
    { id: 'shortcuts', label: 'Keyboard Shortcuts', icon: Keyboard },
    { id: 'files', label: 'File Management', icon: FolderOpen },
    { id: 'browser', label: 'Browser Automation', icon: Globe },
    { id: 'execution', label: 'Task Execution', icon: Terminal },
    { id: 'approvals', label: 'Approvals', icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6">
      {/* Honest Disconnected Status Banner */}
      <section className="shan-surface rounded-2xl p-5 border-amber-500/35 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-semibold text-white">
                Windows 11 Desktop Agent: {isConnected ? 'Connected' : 'Disconnected'}
              </h2>
              <span className="text-xs font-mono text-amber-300">
                · Safe Preview Mode
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Local OS operations cannot execute until the Phase 2 Windows 11 Agent is running and paired. SHAN will never simulate or pretend a local Windows action succeeded while disconnected.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActivePage('devices')}
          className="px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-200 hover:bg-amber-500/25 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
        >
          Configure Device Pairing
        </button>
      </section>

      {/* Honest Blocked Feedback Banner */}
      {dispatchNotice && (
        <div className="shan-surface-elevated rounded-xl p-4 border-cyan-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono text-amber-300">
              Operation Not Executed · {dispatchNotice.command}
            </div>
            <p className="text-xs text-slate-300">{dispatchNotice.reason}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => queueForAgent(dispatchNotice.command)}
              className="px-3.5 py-2 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 whitespace-nowrap cursor-pointer"
            >
              Queue for Phase 2 Agent
            </button>
            <button
              type="button"
              onClick={() => setDispatchNotice(null)}
              className="px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Sub-module Segmented Navigation */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-[#070d1d] border border-slate-800/90">
        {sections.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-cyan-500/18 text-cyan-200 border border-cyan-400/35'
                  : 'text-slate-400 hover:text-slate-100 border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Section Viewports */}
      {section === 'apps' && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SAMPLE_APPS.map((app) => (
            <div key={app.path} className="shan-surface rounded-xl p-5 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">{app.name}</div>
                <div className="text-xs text-slate-400 font-mono mt-0.5">
                  {app.path} · {app.category}
                </div>
              </div>
              <button
                type="button"
                onClick={() => attemptOsAction(`Launch ${app.name} (${app.path})`)}
                className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-medium text-slate-200 hover:border-cyan-400/40 hover:text-cyan-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Launch
              </button>
            </div>
          ))}
        </section>
      )}

      {section === 'windows' && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {WINDOW_ACTIONS.map((action) => (
            <div key={action} className="shan-surface rounded-xl p-5 flex items-center justify-between gap-3">
              <span className="text-sm text-slate-200">{action}</span>
              <button
                type="button"
                onClick={() => attemptOsAction(action)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-cyan-200 hover:border-cyan-400/40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Trigger
              </button>
            </div>
          ))}
        </section>
      )}

      {section === 'shortcuts' && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SHORTCUT_MACROS.map((macro) => (
            <div key={macro.label} className="shan-surface rounded-xl p-5 flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-white">{macro.label}</div>
                <div className="text-xs font-mono text-cyan-300 mt-1">{macro.keys}</div>
              </div>
              <button
                type="button"
                onClick={() => attemptOsAction(`Send Shortcut ${macro.keys} (${macro.label})`)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 hover:border-cyan-400/40 whitespace-nowrap cursor-pointer"
              >
                Dispatch
              </button>
            </div>
          ))}
        </section>
      )}

      {section === 'files' && (
        <section className="shan-surface rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Workstation File System Bridge
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Directory inspection requires an active Windows 11 Agent session. Sample paths below indicate target scopes.
            </p>
          </div>
          <div className="divide-y divide-slate-800/80">
            {SAMPLE_FOLDERS.map((folder) => (
              <div key={folder.path} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-slate-100">{folder.label}</div>
                  <div className="text-xs font-mono text-slate-400">
                    {folder.path} · <span className="text-amber-300/90">{folder.note}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => attemptOsAction(`Inspect Directory ${folder.path}`)}
                  className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 hover:border-cyan-400/40 whitespace-nowrap self-start sm:self-auto cursor-pointer"
                >
                  Request Directory Read
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {section === 'browser' && (
        <section className="shan-surface rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Desktop Browser Automation
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Prepare Playwright or Edge CDP automation targets for Phase 2 execution.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="url"
              value={browserUrl}
              onChange={(e) => setBrowserUrl(e.target.value)}
              placeholder="https://example.com"
              className="flex-1 h-11 px-4 rounded-xl bg-[#040814] border border-slate-800 text-sm font-mono text-cyan-200 focus:outline-none focus:border-cyan-400"
            />
            <button
              type="button"
              onClick={() => attemptOsAction(`Open & Automate Browser Target: ${browserUrl}`)}
              className="h-11 px-5 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 whitespace-nowrap cursor-pointer"
            >
              Dispatch Browser Target
            </button>
          </div>
        </section>
      )}

      {section === 'execution' && (
        <section className="shan-surface rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Protected Shell & Task Execution
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Commands are validated against security approval policies before reaching the Windows 11 Agent.
            </p>
          </div>
          <textarea
            rows={4}
            value={customScript}
            onChange={(e) => setCustomScript(e.target.value)}
            className="w-full p-4 rounded-xl bg-[#040814] border border-slate-800 text-xs font-mono text-cyan-200 focus:outline-none focus:border-cyan-400"
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => attemptOsAction(`Execute Shell Command: ${customScript.slice(0, 60)}`)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Submit Execution Request</span>
            </button>
          </div>
        </section>
      )}

      {section === 'approvals' && (
        <section className="shan-surface rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Permission Approvals Queue
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Review sensitive system operations before dispatching to connected agents.
            </p>
          </div>
          {approvalTasks.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No permission requests in queue.</p>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {approvalTasks.map((task) => (
                <div key={task.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-sm font-medium text-white">{task.title}</div>
                    <p className="text-xs text-slate-400">{task.description}</p>
                    <div className="text-[11px] font-mono text-slate-500">
                      Target: {task.targetDevice || 'Workstation'} · Status: {task.approvalStatus}
                      {task.isSimulated ? ' · Simulated Sample' : ''}
                    </div>
                  </div>
                  {task.approvalStatus === 'pending' ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => resolveApproval(task.id, 'approved')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveApproval(task.id, 'rejected')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-500/15 border border-rose-500/35 text-xs font-medium text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Deny</span>
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs font-mono text-slate-400 capitalize shrink-0">
                      {task.approvalStatus}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
