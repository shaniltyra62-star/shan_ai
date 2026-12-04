import React, { useState, useEffect, useRef } from 'react';
import { Info, Mic, MicOff, Send, Square, Volume2 } from 'lucide-react';
import { useShan } from '../context/ShanContext';
import { CoreState, ShanCore } from '../components/ShanCore';
import { shanApi } from '../services/shanApi';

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

export const VoiceAssistantPage: React.FC = () => {
  const { settings, updateSettings, memories, logActivity, shortcutTriggeredAt } = useShan();

  const [voiceState, setVoiceState] = useState<CoreState>('idle');
  const [transcript, setTranscript] = useState('');
  const [replyText, setReplyText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [manualText, setManualText] = useState('');
  const [barHeights, setBarHeights] = useState<number[]>(Array(24).fill(12));

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    const loadVoices = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const available = window.speechSynthesis.getVoices();
        setVoices(available);
      }
    };
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  // Waveform visualizer animation driven by voiceState
  useEffect(() => {
    if (voiceState === 'idle') {
      setBarHeights(Array(24).fill(10));
      return;
    }
    const interval = setInterval(() => {
      setBarHeights(
        Array.from({ length: 24 }, (_, idx) => {
          const centerFactor = 1 - Math.abs(idx - 11.5) / 14;
          const base = voiceState === 'speaking' ? 28 : voiceState === 'listening' ? 22 : 16;
          return Math.round(base + Math.random() * 54 * centerFactor);
        })
      );
    }, 110);
    return () => clearInterval(interval);
  }, [voiceState]);

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setVoiceState('idle');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = settings.speechSpeed;
    if (settings.voiceName) {
      const chosen = voices.find((v) => v.name === settings.voiceName);
      if (chosen) utterance.voice = chosen;
    }
    utterance.onstart = () => setVoiceState('speaking');
    utterance.onend = () => setVoiceState('idle');
    utterance.onerror = () => setVoiceState('idle');
    window.speechSynthesis.speak(utterance);
  };

  const processVoiceQuery = async (spoken: string) => {
    const cleaned = spoken.trim();
    if (!cleaned) {
      setVoiceState('idle');
      return;
    }
    setTranscript(cleaned);
    setVoiceState('processing');
    setErrorMsg(null);

    try {
      const approvedMemories = settings.injectApprovedMemories
        ? memories.filter((m) => m.approved).map((m) => `${m.title}: ${m.content}`)
        : [];
      const res = await shanApi.sendCommand({
        prompt: cleaned,
        memories: approvedMemories,
        voiceMode: true,
      });
      setReplyText(res.text);
      logActivity('assistant', 'Voice Query Processed', cleaned, 'success');
      if (settings.autoSpeakResponses) {
        speakText(res.text);
      } else {
        setVoiceState('idle');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Voice processing failed.';
      setErrorMsg(msg);
      setVoiceState('idle');
    }
  };

  const startListening = () => {
    if (voiceState === 'listening' && recognitionRef.current) {
      recognitionRef.current.stop();
      setVoiceState('idle');
      return;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setErrorMsg(
        'Browser Web Speech Recognition is unavailable in this environment. Use the text prompt below to test voice synthesis or connect the Windows 11 Agent.'
      );
      return;
    }

    const recognition = new SpeechRec();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognitionRef.current = recognition;
    setErrorMsg(null);
    setVoiceState('listening');

    let latestTranscript = '';

    recognition.onresult = (event) => {
      const items = Array.from(event.results);
      latestTranscript = items.map((r) => r[0]?.transcript || '').join(' ');
      setTranscript(latestTranscript);
    };

    recognition.onerror = (event) => {
      setErrorMsg(`Microphone error: ${event.error}. Verify browser microphone permissions.`);
      setVoiceState('idle');
    };

    recognition.onend = () => {
      if (latestTranscript.trim()) {
        processVoiceQuery(latestTranscript);
      } else {
        setVoiceState('idle');
      }
    };

    try {
      recognition.start();
    } catch {
      setVoiceState('idle');
    }
  };

  useEffect(() => {
    if (shortcutTriggeredAt > 0) {
      // Visual focus indicator when CTRL + SPACE is pressed
      setErrorMsg(null);
    }
  }, [shortcutTriggeredAt]);

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setVoiceState('idle');
  };

  return (
    <div className="space-y-6">
      {/* Windows Agent Capability Notice */}
      <div className="shan-surface rounded-xl px-5 py-4 flex items-start gap-3 border-cyan-500/25">
        <Info className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          <span className="font-semibold text-white">Desktop Voice Architecture Notice: </span>
          Always-on background wake-word detection (<span className="font-mono text-cyan-300">{settings.wakeWord}</span>) and native Windows system-wide voice control require the Windows 11 Desktop Agent (Phase 2). In-browser microphone capture and TTS playback are active here for direct sessions.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Circular Microphone & Visualizer */}
        <section className="lg:col-span-7 shan-surface-elevated rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-between space-y-6">
          <div className="w-full flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Voice Interface</h2>
              <p className="text-xs text-slate-400">
                Active state: <span className="text-cyan-300 capitalize">{voiceState}</span>
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900/90 border border-slate-800">
              {(['idle', 'listening', 'processing', 'speaking'] as CoreState[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setVoiceState(st)}
                  className={`px-2.5 py-1 rounded-md text-xs capitalize transition-colors cursor-pointer ${
                    voiceState === st
                      ? 'bg-cyan-500/20 text-cyan-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="py-2">
            <ShanCore
              state={voiceState}
              size="xl"
              reducedMotion={settings.reducedMotion}
              onClick={startListening}
              label={voiceState === 'idle' ? 'Tap to Speak' : voiceState.toUpperCase()}
            />
          </div>

          {/* Voice Waveform Visualizer */}
          <div
            className="w-full max-w-md h-16 flex items-center justify-center gap-1.5 px-4 rounded-xl bg-[#040814]/80 border border-slate-800/80"
            aria-label="Voice audio spectrum visualizer"
          >
            {barHeights.map((h, i) => (
              <div
                key={i}
                className="w-1.5 rounded-full bg-cyan-400/80 transition-all duration-100"
                style={{ height: `${Math.min(100, h)}%`, opacity: voiceState === 'idle' ? 0.3 : 0.9 }}
              />
            ))}
          </div>

          {/* Primary Microphone Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={startListening}
              className={`h-11 px-6 rounded-xl inline-flex items-center gap-2 text-sm font-medium transition-colors cursor-pointer ${
                voiceState === 'listening'
                  ? 'bg-rose-500 text-white hover:bg-rose-400'
                  : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
              }`}
            >
              {voiceState === 'listening' ? (
                <>
                  <MicOff className="w-4 h-4" />
                  <span>Stop Listening</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" />
                  <span>Start Microphone</span>
                </>
              )}
            </button>

            {voiceState === 'speaking' && (
              <button
                type="button"
                onClick={stopSpeaking}
                className="h-11 px-4 rounded-xl inline-flex items-center gap-2 text-sm font-medium bg-slate-800 text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Stop Audio</span>
              </button>
            )}
          </div>

          {/* Live Transcript & Spoken Reply */}
          <div className="w-full space-y-3 pt-2 border-t border-slate-800/80">
            {errorMsg && <p className="text-xs text-amber-300">{errorMsg}</p>}
            {transcript && (
              <div className="text-xs space-y-1">
                <span className="text-slate-500">Captured Input:</span>
                <p className="text-slate-200">{transcript}</p>
              </div>
            )}
            {replyText && (
              <div className="text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-cyan-300">SHAN Spoken Response:</span>
                  <button
                    type="button"
                    onClick={() => speakText(replyText)}
                    className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Replay</span>
                  </button>
                </div>
                <p className="text-sm text-slate-100 leading-relaxed">{replyText}</p>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                processVoiceQuery(manualText);
                setManualText('');
              }}
              className="flex gap-2 pt-2"
            >
              <input
                type="text"
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                placeholder="Simulate voice phrase or test TTS playback..."
                className="flex-1 h-10 px-3.5 rounded-lg bg-[#040814] border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/50"
              />
              <button
                type="submit"
                disabled={!manualText.trim() || voiceState === 'processing'}
                className="h-10 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-cyan-200 disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Speak Test</span>
              </button>
            </form>
          </div>
        </section>

        {/* Voice, Wake Word & Shortcut Configuration */}
        <section className="lg:col-span-5 shan-surface rounded-2xl p-6 space-y-6">
          <div>
            <h3 className="font-display text-base font-semibold text-white">Voice & Wake Configuration</h3>
            <p className="text-xs text-slate-400 mt-1">
              Settings are persisted locally and synchronized with Phase 2 Windows Agent profiles.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="wake-word-input" className="block text-xs font-medium text-slate-300">
                Wake Word Phrase
              </label>
              <input
                id="wake-word-input"
                type="text"
                value={settings.wakeWord}
                onChange={(e) => updateSettings({ wakeWord: e.target.value.toUpperCase() })}
                className="w-full h-10 px-3.5 rounded-lg bg-[#040814] border border-slate-800 text-sm font-mono text-cyan-200 focus:outline-none focus:border-cyan-400"
              />
              <label className="flex items-center justify-between pt-1 cursor-pointer">
                <span className="text-xs text-slate-400">Enable wake word on Windows Agent</span>
                <input
                  type="checkbox"
                  checked={settings.wakeWordEnabled}
                  onChange={(e) => updateSettings({ wakeWordEnabled: e.target.checked })}
                  className="accent-cyan-400 w-4 h-4"
                />
              </label>
            </div>

            <div className="space-y-1.5 pt-3 border-t border-slate-800/80">
              <label htmlFor="shortcut-input" className="block text-xs font-medium text-slate-300">
                Global Activation Shortcut
              </label>
              <input
                id="shortcut-input"
                type="text"
                value={settings.activationShortcut}
                onChange={(e) => updateSettings({ activationShortcut: e.target.value.toUpperCase() })}
                className="w-full h-10 px-3.5 rounded-lg bg-[#040814] border border-slate-800 text-sm font-mono text-cyan-200 focus:outline-none focus:border-cyan-400"
              />
              <label className="flex items-center justify-between pt-1 cursor-pointer">
                <span className="text-xs text-slate-400">Listen for CTRL + SPACE inside command centre</span>
                <input
                  type="checkbox"
                  checked={settings.shortcutEnabled}
                  onChange={(e) => updateSettings({ shortcutEnabled: e.target.checked })}
                  className="accent-cyan-400 w-4 h-4"
                />
              </label>
            </div>

            <div className="space-y-1.5 pt-3 border-t border-slate-800/80">
              <label htmlFor="voice-select" className="block text-xs font-medium text-slate-300">
                Synthesizer Voice
              </label>
              <select
                id="voice-select"
                value={settings.voiceName}
                onChange={(e) => updateSettings({ voiceName: e.target.value })}
                className="w-full h-10 px-3 rounded-lg bg-[#040814] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
              >
                <option value="">System Default Voice</option>
                {voices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-800/80">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="speech-speed" className="font-medium text-slate-300">
                  Speech Speed
                </label>
                <span className="font-mono text-cyan-300 tabular-nums">{settings.speechSpeed.toFixed(2)}x</span>
              </div>
              <input
                id="speech-speed"
                type="range"
                min="0.6"
                max="1.8"
                step="0.05"
                value={settings.speechSpeed}
                onChange={(e) => updateSettings({ speechSpeed: parseFloat(e.target.value) })}
                className="w-full accent-cyan-400"
              />
            </div>

            <label className="flex items-center justify-between pt-3 border-t border-slate-800/80 cursor-pointer">
              <span className="text-xs text-slate-300">Automatically speak voice responses</span>
              <input
                type="checkbox"
                checked={settings.autoSpeakResponses}
                onChange={(e) => updateSettings({ autoSpeakResponses: e.target.checked })}
                className="accent-cyan-400 w-4 h-4"
              />
            </label>
          </div>
        </section>
      </div>
    </div>
  );
};
