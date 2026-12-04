import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Globe,
  Laptop,
  MessageSquare,
  Mic,
  Send,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useShan } from '../context/ShanContext';
import { CoreState, ShanCore } from '../components/ShanCore';
import { shanApi, SystemSnapshot } from '../services/shanApi';
import { MarkdownText } from '../components/MarkdownText';

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const OverviewPage: React.FC = () => {
  const {
    setActivePage,
    health,
    settings,
    tasks,
    devices,
    memories,
    notifications,
    markNotificationRead,
    clearNotifications,
    logActivity,
    setConversations,
    setActiveConversationId,
  } = useShan();

  const [now, setNow] = useState(() => new Date());
  const [commandInput, setCommandInput] = useState('');
  const [coreState, setCoreState] = useState<CoreState>('idle');
  const [systemSnapshot, setSystemSnapshot] = useState<SystemSnapshot | null>(null);
  const [commandResponse, setCommandResponse] = useState<string | null>(null);
  const [commandError, setCommandError] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string>('');
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    const refreshSnapshot = async () => {
      try {
        const snapshot = await shanApi.getSystemSnapshot();
        if (active) setSystemSnapshot(snapshot);
      } catch {
        if (active) setSystemSnapshot(null);
      }
    };
    void refreshSnapshot();
    const timer = window.setInterval(refreshSnapshot, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const executeInstruction = async (rawPrompt: string) => {
    const trimmed = rawPrompt.trim();
    if (!trimmed) return;

    setCoreState('processing');
    setCommandError(null);
    setLastPrompt(trimmed);

    try {
      const approvedMemories = settings.injectApprovedMemories
        ? memories.filter((m) => m.approved).map((m) => `${m.title}: ${m.content}`)
        : [];
      const result = await shanApi.sendCommand({
        prompt: trimmed,
        memories: approvedMemories,
      });
      setCommandResponse(result.text);
      logActivity('assistant', 'Overview Instruction Executed', trimmed, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach SHAN Core.';
      setCommandError(msg);
      logActivity('assistant', 'Overview Instruction Failed', msg, 'error');
    } finally {
      setCoreState('idle');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeInstruction(commandInput);
  };

  const handleMicrophoneToggle = () => {
    if (coreState === 'listening' && recognitionRef.current) {
      recognitionRef.current.stop();
      setCoreState('idle');
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setActivePage('voice');
      return;
    }

    const recognition = new SpeechRec();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognitionRef.current = recognition;
    setCoreState('listening');
    setCommandError(null);

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      if (transcript) {
        setCommandInput(transcript);
        executeInstruction(transcript);
      } else {
        setCoreState('idle');
      }
    };

    recognition.onerror = () => {
      setCoreState('idle');
      setCommandError('Microphone input did not capture speech. You can type a command or open Voice Assistant.');
    };

    recognition.onend = () => {
      setCoreState((prev) => (prev === 'listening' ? 'idle' : prev));
    };

    try {
      recognition.start();
    } catch {
      setCoreState('idle');
      setActivePage('voice');
    }
  };

  const continueInChat = () => {
    if (!lastPrompt && !commandResponse) {
      setActivePage('chat');
      return;
    }
    const newId = `conv-${Date.now()}`;
    const timestamp = new Date().toISOString();
    setConversations((prev) => [
      {
        id: newId,
        title: lastPrompt.slice(0, 42) || 'Command Session',
        model: settings.defaultModel,
        updatedAt: timestamp,
        messages: [
          { id: `u-${Date.now()}`, role: 'user', content: lastPrompt, timestamp },
          ...(commandResponse
            ? [
                {
                  id: `a-${Date.now() + 1}`,
                  role: 'assistant' as const,
                  content: commandResponse,
                  timestamp,
                  modelUsed: 'gemini-2.5-flash',
                },
              ]
            : []),
        ],
      },
      ...prev,
    ]);
    setActiveConversationId(newId);
    setActivePage('chat');
  };

  const windowsNode = devices.find((d) => d.platform === 'windows11');
  const androidNode = devices.find((d) => d.platform === 'android');
  const pendingApprovals = tasks.filter((t) => t.approvalStatus === 'pending').length;

  return (
    <div className="space-y-6">
      {/* Primary Command Hero */}
      <section className="shan-surface-elevated rounded-2xl p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Central Animated SHAN Core */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center py-2">
            <ShanCore
              state={coreState}
              size="xl"
              reducedMotion={settings.reducedMotion}
              onClick={() => setActivePage('voice')}
            />
          </div>

          {/* Greeting, Clock, and Instruction Input */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
              <div>
                <p className="text-xs font-mono text-cyan-300/90 tracking-wide mb-1">
                  SHAN AI · Ultimate JARVIS Edition
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white tracking-tight">
                  Good day. I am SHAN.
                </h2>
              </div>
              <div className="text-left sm:text-right font-mono tabular-nums">
                <div className="text-xl font-semibold text-cyan-200">
                  {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </div>
                <div className="text-xs text-slate-400">
                  {now.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <label htmlFor="overview-command-input" className="block text-xs font-medium text-slate-400">
                Direct Command Interface
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <input
                    id="overview-command-input"
                    type="text"
                    value={commandInput}
                    onChange={(e) => setCommandInput(e.target.value)}
                    placeholder="Ask SHAN to analyze, draft, plan, or prepare a briefing..."
                    className="w-full h-11 px-4 rounded-xl bg-[#040814] border border-cyan-500/25 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleMicrophoneToggle}
                    aria-label="Activate microphone"
                    className={`h-11 px-4 rounded-xl inline-flex items-center gap-2 text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      coreState === 'listening'
                        ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                        : 'bg-slate-900/80 text-cyan-200 border-cyan-500/30 hover:bg-cyan-500/15'
                    }`}
                  >
                    <Mic className="w-4 h-4" />
                    <span>{coreState === 'listening' ? 'Listening' : 'Speak'}</span>
                  </button>
                  <button
                    type="submit"
                    disabled={coreState === 'processing' || !commandInput.trim()}
                    className="h-11 px-5 rounded-xl inline-flex items-center gap-2 text-sm font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{coreState === 'processing' ? 'Thinking' : 'Send'}</span>
                  </button>
                </div>
              </div>
            </form>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActivePage('chat')}
                className="px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-900/75 border border-slate-700/80 text-slate-200 hover:border-cyan-400/40 hover:text-cyan-200 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
                <span>Open AI Chat</span>
              </button>
              <button
                type="button"
                onClick={() => setActivePage('web')}
                className="px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-900/75 border border-slate-700/80 text-slate-200 hover:border-cyan-400/40 hover:text-cyan-200 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-cyan-400" />
                <span>Web Intelligence</span>
              </button>
              <button
                type="button"
                onClick={() => setActivePage('voice')}
                className="px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-900/75 border border-slate-700/80 text-slate-200 hover:border-cyan-400/40 hover:text-cyan-200 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Voice Assistant</span>
              </button>
              <button
                type="button"
                onClick={() => setActivePage('devices')}
                className="px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-900/75 border border-slate-700/80 text-slate-200 hover:border-cyan-400/40 hover:text-cyan-200 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Laptop className="w-3.5 h-3.5 text-cyan-400" />
                <span>Pair Device</span>
              </button>
            </div>

            {/* Live Response Area */}
            {(commandResponse || commandError) && (
              <div className="pt-4 border-t border-slate-800/80 space-y-3">
                {commandError ? (
                  <p className="text-sm text-rose-300">{commandError}</p>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1.5 text-cyan-300">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>SHAN Response</span>
                      </span>
                      <button
                        type="button"
                        onClick={continueInChat}
                        className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 cursor-pointer"
                      >
                        <span>Continue in AI Chat</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <MarkdownText content={commandResponse || ''} />
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Live system telemetry from the authenticated Windows host */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-semibold text-white">Live System Telemetry</h3>
            <p className="text-[11px] text-slate-500">Refreshes every 15 seconds · process metadata only, no keystrokes or screen capture</p>
          </div>
          <span className={`text-[11px] font-mono ${systemSnapshot ? 'text-emerald-400' : 'text-amber-400'}`}>
            {systemSnapshot ? 'HOST CONNECTED' : 'WAITING FOR API TOKEN'}
          </span>
        </div>
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="shan-surface rounded-xl p-5 space-y-2">
            <div className="text-xs text-slate-400">SHAN Core</div>
            <div className="text-lg font-display font-semibold text-white">{health ? 'Online' : 'Offline'}</div>
            <p className="text-xs text-slate-400">{systemSnapshot?.computer || 'Local Windows host'}</p>
          </div>
          <div className="shan-surface rounded-xl p-5 space-y-2">
            <div className="text-xs text-slate-400">CPU Usage</div>
            <div className="text-lg font-display font-semibold text-white">{typeof systemSnapshot?.cpu_percent === 'number' ? `${systemSnapshot.cpu_percent.toFixed(0)}%` : '—'}</div>
            <p className="text-xs text-slate-400">Current system load</p>
          </div>
          <div className="shan-surface rounded-xl p-5 space-y-2">
            <div className="text-xs text-slate-400">Memory Usage</div>
            <div className="text-lg font-display font-semibold text-white">{typeof systemSnapshot?.ram?.used_percent === 'number' ? `${systemSnapshot.ram.used_percent.toFixed(0)}%` : '—'}</div>
            <p className="text-xs text-slate-400">{systemSnapshot?.ram ? `${systemSnapshot.ram.total_gb.toFixed(1)} GB total RAM` : 'RAM telemetry unavailable'}</p>
          </div>
          <div className="shan-surface rounded-xl p-5 space-y-2">
            <div className="text-xs text-slate-400">Running Processes</div>
            <div className="text-lg font-display font-semibold text-white">{systemSnapshot?.processes?.length ?? '—'}</div>
            <p className="text-xs text-slate-400">{typeof systemSnapshot?.disk?.free_gb === 'number' ? `${systemSnapshot.disk.free_gb.toFixed(1)} GB disk free` : 'Disk telemetry'}</p>
          </div>
        </section>
      </section>

      {/* Recent Tasks & Notifications */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 shan-surface rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-white">Recent Tasks</h3>
              <p className="text-xs text-slate-400">Tasks created in this SHAN session</p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('tasks')}
              className="text-xs font-medium text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Open Task Manager</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-800/80">
            {tasks.slice(0, 4).map((task) => (
              <div key={task.id} className="py-3.5 flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-medium text-slate-100 truncate">{task.title}</div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span>{task.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{task.status}</span>
                    {task.isSimulated && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-300/90">Simulated Sample</span>
                      </>
                    )}
                  </div>
                </div>
                <span className="text-xs font-mono text-cyan-300 tabular-nums shrink-0">
                  {task.progress}%
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 shan-surface rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-cyan-400" />
              <h3 className="font-display text-base font-semibold text-white">Notifications</h3>
            </div>
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={clearNotifications}
                className="text-xs text-slate-400 hover:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              All notifications cleared.
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {notifications.map((notif) => (
                <div key={notif.id} className="py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-100 inline-flex items-center gap-1.5">
                      {notif.type === 'warning' && (
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      )}
                      <span>{notif.title}</span>
                    </span>
                    <span className="text-xs text-slate-500 shrink-0">{notif.time}</span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{notif.message}</p>
                  {!notif.read && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(notif.id)}
                      className="text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
