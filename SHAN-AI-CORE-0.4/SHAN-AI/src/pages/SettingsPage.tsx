import React, { useState, useEffect } from 'react';
import { RotateCcw, ShieldCheck } from 'lucide-react';
import { useShan } from '../context/ShanContext';
import { shanApi } from '../services/shanApi';

type SettingsTab =
  | 'general'
  | 'providers'
  | 'voice'
  | 'wakeword'
  | 'shortcuts'
  | 'appearance'
  | 'security'
  | 'devices'
  | 'memory'
  | 'notifications';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, resetSettings, setActivePage, memories, deleteMemory } = useShan();
  const [tab, setTab] = useState<SettingsTab>('general');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [apiToken, setApiToken] = useState(() => typeof window !== 'undefined' ? localStorage.getItem('shan_api_token') || '' : '');

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      setVoices(window.speechSynthesis.getVoices());
    }
  }, []);

  const tabs: Array<{ id: SettingsTab; label: string }> = [
    { id: 'general', label: 'General' },
    { id: 'providers', label: 'AI Providers' },
    { id: 'voice', label: 'Voice' },
    { id: 'wakeword', label: 'Wake Word' },
    { id: 'shortcuts', label: 'Shortcuts' },
    { id: 'appearance', label: 'Appearance' },
    { id: 'security', label: 'Security' },
    { id: 'devices', label: 'Device Connections' },
    { id: 'memory', label: 'Memory' },
    { id: 'notifications', label: 'Notifications' },
  ];

  const handleClearMemories = () => {
    memories.forEach((m) => deleteMemory(m.id));
    setStatusNote('All stored memories cleared.');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Settings Category List */}
      <aside className="lg:col-span-3 shan-surface rounded-2xl p-3 space-y-1 self-start">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
              tab === item.id
                ? 'bg-cyan-500/18 text-cyan-200 border border-cyan-400/35'
                : 'text-slate-400 hover:text-white hover:bg-slate-900/50 border border-transparent'
            }`}
          >
            {item.label}
          </button>
        ))}

        <div className="pt-3 mt-3 border-t border-slate-800/80 px-1">
          <button
            type="button"
            onClick={() => {
              resetSettings();
              setStatusNote('Settings restored to defaults.');
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs text-slate-400 hover:text-rose-300 hover:bg-slate-900 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </aside>

      {/* Active Settings Form */}
      <section className="lg:col-span-9 shan-surface rounded-2xl p-6 space-y-6">
        {statusNote && (
          <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-400/30 text-xs text-cyan-200 flex items-center justify-between">
            <span>{statusNote}</span>
            <button type="button" onClick={() => setStatusNote(null)} className="text-slate-400 hover:text-white cursor-pointer">
              Dismiss
            </button>
          </div>
        )}

        {tab === 'general' && (
          <div className="space-y-5">
            <h2 className="font-display text-lg font-semibold text-white">General Preferences</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs text-slate-300">Operator Display Name</label>
                <input
                  type="text"
                  value={settings.userName}
                  onChange={(e) => updateSettings({ userName: e.target.value })}
                  className="w-full h-10 px-3.5 rounded-lg bg-[#040814] border border-slate-800 text-sm text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs text-slate-300">Assistant Response Tone</label>
                <select
                  value={settings.assistantPersona}
                  onChange={(e) =>
                    updateSettings({
                      assistantPersona: e.target.value as 'balanced' | 'concise' | 'analytical',
                    })
                  }
                  className="w-full h-10 px-3 rounded-lg bg-[#040814] border border-slate-800 text-xs text-slate-200"
                >
                  <option value="balanced">Balanced JARVIS Executive</option>
                  <option value="concise">Ultra-Concise Briefing</option>
                  <option value="analytical">Deep Technical Analysis</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {tab === 'providers' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-lg font-semibold text-white">AI Provider Preferences</h2>
              <button
                type="button"
                onClick={() => setActivePage('brain')}
                className="text-xs text-cyan-300 hover:underline cursor-pointer"
              >
                Open AI Brain Dashboard
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs text-slate-300">Default Cloud Model</label>
                <select
                  value={settings.defaultModel}
                  onChange={(e) => updateSettings({ defaultModel: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg bg-[#040814] border border-slate-800 text-xs text-cyan-200"
                >
                  <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                  <option value="gemini-2.5-flash-lite">gemini-2.5-flash-lite</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs text-slate-300">Default Reasoning Depth</label>
                <select
                  value={settings.thinkingLevel}
                  onChange={(e) =>
                    updateSettings({ thinkingLevel: e.target.value as 'LOW' | 'MEDIUM' | 'HIGH' })
                  }
                  className="w-full h-10 px-3 rounded-lg bg-[#040814] border border-slate-800 text-xs text-slate-200"
                >
                  <option value="LOW">LOW (Lowest Latency)</option>
                  <option value="MEDIUM">MEDIUM (Balanced)</option>
                  <option value="HIGH">HIGH (Deep Reasoning)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {tab === 'voice' && (
          <div className="space-y-5">
            <h2 className="font-display text-lg font-semibold text-white">Voice Synthesis Settings</h2>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs text-slate-300">Speech Voice</label>
                <select
                  value={settings.voiceName}
                  onChange={(e) => updateSettings({ voiceName: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg bg-[#040814] border border-slate-800 text-xs text-slate-200"
                >
                  <option value="">System Default</option>
                  {voices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Speech Speed</span>
                  <span className="font-mono text-cyan-300 tabular-nums">{settings.speechSpeed.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min="0.6"
                  max="1.8"
                  step="0.05"
                  value={settings.speechSpeed}
                  onChange={(e) => updateSettings({ speechSpeed: parseFloat(e.target.value) })}
                  className="w-full accent-cyan-400"
                />
              </div>

              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span>Auto-speak responses in Voice Assistant</span>
                <input
                  type="checkbox"
                  checked={settings.autoSpeakResponses}
                  onChange={(e) => updateSettings({ autoSpeakResponses: e.target.checked })}
                  className="accent-cyan-400 w-4 h-4"
                />
              </label>
            </div>
          </div>
        )}

        {tab === 'wakeword' && (
          <div className="space-y-5">
            <h2 className="font-display text-lg font-semibold text-white">Wake Word Configuration</h2>
            <p className="text-xs text-slate-400">
              Default wake word is <span className="font-mono text-cyan-300">HEY SHAN</span>. Continuous background wake-word listening activates once connected to the Windows 11 Desktop Agent.
            </p>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs text-slate-300">Wake Word Phrase</label>
                <input
                  type="text"
                  value={settings.wakeWord}
                  onChange={(e) => updateSettings({ wakeWord: e.target.value.toUpperCase() })}
                  className="w-full h-10 px-3.5 rounded-lg bg-[#040814] border border-slate-800 text-sm font-mono text-cyan-200"
                />
              </div>
              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span>Enable Wake Word Detection (Windows Agent)</span>
                <input
                  type="checkbox"
                  checked={settings.wakeWordEnabled}
                  onChange={(e) => updateSettings({ wakeWordEnabled: e.target.checked })}
                  className="accent-cyan-400 w-4 h-4"
                />
              </label>
            </div>
          </div>
        )}

        {tab === 'shortcuts' && (
          <div className="space-y-5">
            <h2 className="font-display text-lg font-semibold text-white">Keyboard Shortcuts</h2>
            <p className="text-xs text-slate-400">
              Default activation shortcut is <span className="font-mono text-cyan-300">CTRL + SPACE</span>. Pressing Ctrl + Space inside the browser navigates directly to Voice Core.
            </p>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs text-slate-300">Primary Activation Shortcut</label>
                <input
                  type="text"
                  value={settings.activationShortcut}
                  onChange={(e) => updateSettings({ activationShortcut: e.target.value.toUpperCase() })}
                  className="w-full h-10 px-3.5 rounded-lg bg-[#040814] border border-slate-800 text-sm font-mono text-cyan-200"
                />
              </div>
              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span>Enable Global Command Shortcut</span>
                <input
                  type="checkbox"
                  checked={settings.shortcutEnabled}
                  onChange={(e) => updateSettings({ shortcutEnabled: e.target.checked })}
                  className="accent-cyan-400 w-4 h-4"
                />
              </label>
            </div>
          </div>
        )}

        {tab === 'appearance' && (
          <div className="space-y-5">
            <h2 className="font-display text-lg font-semibold text-white">Appearance & Telemetry Density</h2>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs text-slate-300">Core Glow Profile</label>
                <select
                  value={settings.glowIntensity}
                  onChange={(e) =>
                    updateSettings({ glowIntensity: e.target.value as 'subtle' | 'standard' | 'vivid' })
                  }
                  className="w-full h-10 px-3 rounded-lg bg-[#040814] border border-slate-800 text-xs text-slate-200"
                >
                  <option value="subtle">Subtle</option>
                  <option value="standard">Standard JARVIS</option>
                  <option value="vivid">Vivid Cyan</option>
                </select>
              </div>
              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span>Compact Workspace Spacing</span>
                <input
                  type="checkbox"
                  checked={settings.compactDensity}
                  onChange={(e) => updateSettings({ compactDensity: e.target.checked })}
                  className="accent-cyan-400 w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span>Reduce Core Orbital Motion</span>
                <input
                  type="checkbox"
                  checked={settings.reducedMotion}
                  onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
                  className="accent-cyan-400 w-4 h-4"
                />
              </label>
            </div>
          </div>
        )}

        {tab === 'security' && (
          <div className="space-y-5">
            <h2 className="font-display text-lg font-semibold text-white">Security & Execution Policy</h2>
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-300 leading-relaxed">
                All Gemini API requests run strictly through the server-side Express proxy. No secret keys are stored or bundled in browser code.
              </p>
            </div>
            <div className="space-y-4">
              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span>Require explicit operator approval for Windows OS actions</span>
                <input
                  type="checkbox"
                  checked={settings.requireOsApproval}
                  onChange={(e) => updateSettings({ requireOsApproval: e.target.checked })}
                  className="accent-cyan-400 w-4 h-4"
                />
              </label>
              <div className="space-y-1.5">
                <label className="block text-xs text-slate-300">Remote Session Auto-Lock (Minutes)</label>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={settings.sessionAutoLockMinutes}
                  onChange={(e) =>
                    updateSettings({ sessionAutoLockMinutes: Number(e.target.value) || 30 })
                  }
                  className="w-40 h-10 px-3.5 rounded-lg bg-[#040814] border border-slate-800 text-xs font-mono text-cyan-200 tabular-nums"
                />
              </div>
            </div>
          </div>
        )}

        {tab === 'devices' && (
          <div className="space-y-5">
            <h2 className="font-display text-lg font-semibold text-white">Backend & Device Relay Endpoints</h2>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs text-slate-300">SHAN API Token</label>
                <input
                  type="password"
                  autoComplete="off"
                  value={apiToken}
                  onChange={(e) => {
                    setApiToken(e.target.value);
                    shanApi.setToken(e.target.value);
                  }}
                  placeholder="Paste the token from backend/.env"
                  className="w-full h-10 px-3.5 rounded-lg bg-[#040814] border border-slate-800 text-xs font-mono text-cyan-200"
                />
                <p className="text-[11px] text-slate-500">Stored in this browser on this computer. Never share this token or put it in screenshots.</p>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs text-slate-300">Python / FastAPI Backend URL</label>
                <input
                  type="text"
                  value={settings.fastApiBaseUrl}
                  onChange={(e) => updateSettings({ fastApiBaseUrl: e.target.value })}
                  className="w-full h-10 px-3.5 rounded-lg bg-[#040814] border border-slate-800 text-xs font-mono text-cyan-200"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs text-slate-300">Windows 11 Agent WebSocket URL</label>
                <input
                  type="text"
                  value={settings.windowsAgentWsUrl}
                  onChange={(e) => updateSettings({ windowsAgentWsUrl: e.target.value })}
                  className="w-full h-10 px-3.5 rounded-lg bg-[#040814] border border-slate-800 text-xs font-mono text-cyan-200"
                />
              </div>
            </div>
          </div>
        )}

        {tab === 'memory' && (
          <div className="space-y-5">
            <h2 className="font-display text-lg font-semibold text-white">Memory Retention Settings</h2>
            <div className="space-y-4">
              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span>Inject approved memories into AI Chat & Voice prompts</span>
                <input
                  type="checkbox"
                  checked={settings.injectApprovedMemories}
                  onChange={(e) => updateSettings({ injectApprovedMemories: e.target.checked })}
                  className="accent-cyan-400 w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span>Auto-suggest memory entries from conversations</span>
                <input
                  type="checkbox"
                  checked={settings.autoSaveMemories}
                  onChange={(e) => updateSettings({ autoSaveMemories: e.target.checked })}
                  className="accent-cyan-400 w-4 h-4"
                />
              </label>
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-xs text-slate-400">Stored entries: {memories.length}</span>
                <button
                  type="button"
                  onClick={handleClearMemories}
                  className="px-3.5 py-2 rounded-lg bg-rose-500/15 border border-rose-500/35 text-xs text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                >
                  Clear All Memories
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'notifications' && (
          <div className="space-y-5">
            <h2 className="font-display text-lg font-semibold text-white">Notification Preferences</h2>
            <div className="space-y-4">
              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span>Show command centre alerts & approval banners</span>
                <input
                  type="checkbox"
                  checked={settings.desktopNotifications}
                  onChange={(e) => updateSettings({ desktopNotifications: e.target.checked })}
                  className="accent-cyan-400 w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                <span>Enable interface audio feedback tones</span>
                <input
                  type="checkbox"
                  checked={settings.soundEffects}
                  onChange={(e) => updateSettings({ soundEffects: e.target.checked })}
                  className="accent-cyan-400 w-4 h-4"
                />
              </label>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
