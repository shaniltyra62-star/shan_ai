import React, { useState } from 'react';
import { CheckCircle2, Cpu, RefreshCw, Server, ShieldCheck } from 'lucide-react';
import { useShan } from '../context/ShanContext';
import { AiProviderConfig } from '../types/shan';
import { shanApi } from '../services/shanApi';

export const AiBrainPage: React.FC = () => {
  const {
    providers,
    updateProvider,
    routingRules,
    updateRoutingRule,
    settings,
    updateSettings,
    health,
    refreshHealth,
    logActivity,
  } = useShan();

  const [testingId, setTestingId] = useState<string | null>(null);
  const [testMessage, setTestMessage] = useState<string | null>(null);

  const handleTestProvider = async (provider: AiProviderConfig) => {
    setTestingId(provider.id);
    setTestMessage(null);
    try {
      const live = await shanApi.getProviders();
      const providerId = provider.id === 'ollama' ? 'local' : provider.id;
      const result = live.find((item) => item.id === providerId);
      if (!result) throw new Error('Provider is not reported by the local SHAN backend.');
      const available = result.available === true;
      const status: AiProviderConfig['status'] = available
        ? 'connected'
        : result.configured ? 'adapter_ready' : 'missing_key';
      updateProvider(provider.id, { status, selectedModel: result.model || provider.selectedModel });
      setTestMessage(
        available
          ? `${provider.name} is reachable and configured (${result.model}).`
          : result.configured
            ? `${provider.name} is configured. Its live availability will be confirmed when SHAN sends the first request.`
            : `${provider.name} is not configured. Add its key in backend/.env if you want to use this optional provider.`
      );
      logActivity('assistant', `Provider Check: ${provider.name}`, `Backend status: ${status}.`, available ? 'success' : 'warning');
    } catch (error) {
      setTestMessage(error instanceof Error ? error.message : 'Could not contact SHAN Core. Check the backend URL and API token.');
      logActivity('assistant', `Provider Check Failed: ${provider.name}`, 'Could not query the local provider router.', 'error');
    } finally {
      setTestingId(null);
    }
  };

  const getStatusLabel = (status: AiProviderConfig['status']) => {
    switch (status) {
      case 'connected':
        return { text: 'Connected', cls: 'text-emerald-400' };
      case 'adapter_ready':
        return { text: 'Configured', cls: 'text-cyan-300' };
      case 'missing_key':
        return { text: 'Not configured', cls: 'text-amber-400' };
      default:
        return { text: 'Disconnected', cls: 'text-slate-400' };
    }
  };

  return (
    <div className="space-y-6">
      {/* Security & Architecture Header */}
      <section className="shan-surface rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-cyan-300">
            <ShieldCheck className="w-4 h-4" />
            <span>Local-first AI routing</span>
          </div>
          <h2 className="font-display text-xl font-semibold text-white">
            Multi-Provider AI Brain & Routing
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
            Manage model providers, local Ollama endpoints, and task-based routing. Provider credentials stay in the local backend environment file; only the SHAN device token is stored in this browser.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <div>
            <label htmlFor="default-model-global" className="block text-[11px] text-slate-400 mb-1">
              Default System Model
            </label>
            <select
              id="default-model-global"
              value={settings.defaultModel}
              onChange={(e) => updateSettings({ defaultModel: e.target.value })}
              className="h-10 px-3 rounded-lg bg-[#040814] border border-cyan-500/30 text-xs text-cyan-100 focus:outline-none focus:border-cyan-400"
            >
              <option value="qwen2.5:1.5b">qwen2.5:1.5b (Local Ollama)</option>
              <option value="gemini-2.5-flash">gemini-2.5-flash (Google Gemini)</option>
              <option value="gpt-4.1-mini">gpt-4.1-mini (OpenAI)</option>
              <option value="claude-3-5-haiku-latest">claude-3-5-haiku-latest (Anthropic)</option>
            </select>
          </div>
        </div>
      </section>

      {testMessage && (
        <div className="shan-surface rounded-xl px-4 py-3 text-xs text-cyan-200 flex items-center justify-between gap-3 border-cyan-500/30">
          <span>{testMessage}</span>
          <button
            type="button"
            onClick={() => setTestMessage(null)}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Provider Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {providers.map((provider) => {
          const statusMeta = getStatusLabel(provider.status);
          return (
            <article key={provider.id} className="shan-surface rounded-2xl p-5 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-white">
                      {provider.name}
                    </h3>
                    <div className="text-xs text-slate-400 mt-0.5">
                      <span>{provider.vendor}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className={statusMeta.cls}>{statusMeta.text}</span>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={provider.enabled}
                      onChange={(e) => updateProvider(provider.id, { enabled: e.target.checked })}
                      className="accent-cyan-400 w-4 h-4"
                    />
                    <span>Enabled</span>
                  </label>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">{provider.description}</p>

                <div className="space-y-2.5 pt-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Selected Model</label>
                    <select
                      value={provider.selectedModel}
                      onChange={(e) => updateProvider(provider.id, { selectedModel: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-lg bg-[#040814] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
                    >
                      {provider.availableModels.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      {provider.isLocal ? 'Local Host Endpoint' : 'Backend Proxy / Endpoint'}
                    </label>
                    <input
                      type="text"
                      value={provider.endpoint}
                      readOnly={provider.id === 'gemini'}
                      onChange={(e) => updateProvider(provider.id, { endpoint: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-lg bg-[#040814] border border-slate-800 text-xs font-mono text-cyan-200 focus:outline-none focus:border-cyan-400 read-only:opacity-75"
                    />
                  </div>

                  <div className="text-[11px] text-slate-500 font-mono">
                    Backend Env Ref: {provider.envKeyName}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400 truncate">{provider.notes}</span>
                <button
                  type="button"
                  onClick={() => handleTestProvider(provider)}
                  disabled={testingId === provider.id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 border border-cyan-500/25 text-cyan-200 hover:bg-cyan-500/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${testingId === provider.id ? 'animate-spin' : ''}`} />
                  <span>Verify</span>
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Task-Based Model Routing */}
      <section className="shan-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span>Task-Based Model Routing</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Assign preferred provider and model profiles per workload type.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-400 flex items-center gap-1.5">
            <Server className="w-3.5 h-3.5 text-cyan-400" />
            <span>FastAPI Target: {settings.fastApiBaseUrl}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-medium text-slate-400">
                <th className="py-2.5 pr-4">Workload</th>
                <th className="py-2.5 pr-4">Provider</th>
                <th className="py-2.5 pr-4">Assigned Model</th>
                <th className="py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {routingRules.map((rule) => {
                const matchedProvider = providers.find((p) => p.id === rule.providerId);
                return (
                  <tr key={rule.taskType} className="hover:bg-slate-900/35">
                    <td className="py-3 pr-4">
                      <div className="font-medium text-slate-100">{rule.label}</div>
                      <div className="text-slate-400 text-[11px]">{rule.description}</div>
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={rule.providerId}
                        onChange={(e) => {
                          const nextPid = e.target.value as AiProviderConfig['id'];
                          const nextProv = providers.find((p) => p.id === nextPid);
                          updateRoutingRule(rule.taskType, {
                            providerId: nextPid,
                            model: nextProv?.selectedModel || rule.model,
                          });
                        }}
                        className="h-9 px-2.5 rounded-lg bg-[#040814] border border-slate-800 text-xs text-slate-200"
                      >
                        {providers.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={rule.model}
                        onChange={(e) => updateRoutingRule(rule.taskType, { model: e.target.value })}
                        className="h-9 px-2.5 rounded-lg bg-[#040814] border border-slate-800 text-xs font-mono text-cyan-200"
                      >
                        {(matchedProvider?.availableModels || [rule.model]).map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 text-right">
                      <span className="inline-flex items-center gap-1 text-slate-300">
                        <CheckCircle2
                          className={`w-3.5 h-3.5 ${
                            rule.providerId === 'ollama' ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        />
                        <span>{rule.providerId === 'ollama' ? 'Local-first' : 'Optional provider'}</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
