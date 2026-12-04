import React, { useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Globe,
  History,
  Link2,
  Search,
  Trash2,
} from 'lucide-react';
import { useShan } from '../context/ShanContext';
import { shanApi } from '../services/shanApi';
import { ResearchRecord } from '../types/shan';
import { MarkdownText } from '../components/MarkdownText';

export const WebIntelligencePage: React.FC = () => {
  const {
    researchHistory,
    addResearchRecord,
    savedSources,
    toggleSaveSource,
    removeSavedSource,
  } = useShan();

  const [mode, setMode] = useState<'search' | 'url'>('search');
  const [queryInput, setQueryInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [progressStage, setProgressStage] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeRecord, setActiveRecord] = useState<ResearchRecord | null>(
    () => researchHistory[0] || null
  );
  const [rightTab, setRightTab] = useState<'history' | 'saved'>('history');

  const handleResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (mode === 'search' && !queryInput.trim()) return;
    if (mode === 'url' && !urlInput.trim()) return;

    setLoading(true);
    setErrorMsg(null);
    setProgressStage(
      mode === 'url'
        ? 'Fetching URL context and analyzing page structure...'
        : 'Querying Google Search grounding index...'
    );

    try {
      const stageTimer = setTimeout(() => {
        setProgressStage('Synthesizing executive brief and extracting citations...');
      }, 1400);

      const res = await shanApi.runResearch({
        mode,
        query: queryInput.trim(),
        url: urlInput.trim(),
      });

      clearTimeout(stageTimer);

      const record: ResearchRecord = {
        id: `res-${Date.now()}`,
        mode: res.mode,
        query: res.query,
        summary: res.summary,
        sources: res.sources,
        createdAt: new Date().toISOString(),
        modelUsed: res.modelUsed,
      };
      addResearchRecord({
        mode: res.mode,
        query: res.query,
        summary: res.summary,
        sources: res.sources,
        modelUsed: res.modelUsed,
      });
      setActiveRecord(record);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Research request failed.');
    } finally {
      setLoading(false);
      setProgressStage('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & URL Summarizer Bar */}
      <section className="shan-surface-elevated rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Grounded Web Intelligence
            </h2>
            <p className="text-xs text-slate-400">
              Live Google Search grounding and URL page summarization powered by Gemini.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#040814] border border-slate-800 self-start">
            <button
              type="button"
              onClick={() => setMode('search')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                mode === 'search' ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Web Research</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('url')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                mode === 'url' ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>Website Summary</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleResearch} className="space-y-3">
          {mode === 'url' && (
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Enter website URL to summarize (e.g. https://fastapi.tiangolo.com)"
              className="w-full h-11 px-4 rounded-xl bg-[#040814] border border-cyan-500/25 text-sm font-mono text-cyan-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          )}

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder={
                mode === 'url'
                  ? 'Optional focus prompt (e.g. Extract key architectural features)...'
                  : 'Enter a research topic or live web query...'
              }
              className="flex-1 h-11 px-4 rounded-xl bg-[#040814] border border-cyan-500/25 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <button
              type="submit"
              disabled={loading || (mode === 'search' ? !queryInput.trim() : !urlInput.trim())}
              className="h-11 px-6 rounded-xl bg-cyan-500 text-slate-950 font-medium text-sm hover:bg-cyan-400 disabled:opacity-45 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Globe className="w-4 h-4" />
              <span>{loading ? 'Researching...' : mode === 'url' ? 'Summarize URL' : 'Run Research'}</span>
            </button>
          </div>
        </form>

        {/* Task Progress Indicator */}
        {loading && (
          <div className="pt-2 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-cyan-300">
              <span>{progressStage}</span>
              <span>Active</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
              <div className="h-full w-2/3 bg-cyan-400 rounded-full transition-all duration-500" />
            </div>
          </div>
        )}

        {errorMsg && <p className="text-xs text-rose-300">{errorMsg}</p>}
      </section>

      {/* Workspace + History / Saved Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Research Synthesis Workspace */}
        <section className="lg:col-span-8 shan-surface rounded-2xl p-6 space-y-5">
          {!activeRecord ? (
            <div className="py-16 text-center space-y-2">
              <Globe className="w-8 h-8 text-cyan-400/70 mx-auto" />
              <h3 className="font-display text-base font-semibold text-white">
                Research Workspace Ready
              </h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Run a grounded web query or enter a website URL above to generate an executive summary with clickable source citations.
              </p>
            </div>
          ) : (
            <>
              <div className="pb-4 border-b border-slate-800/80 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-cyan-300">
                    {activeRecord.mode === 'url' ? 'Website Summary' : 'Grounded Web Search'} ·{' '}
                    {new Date(activeRecord.createdAt).toLocaleString()}
                  </div>
                  <h3 className="font-display text-lg font-semibold text-white mt-1">
                    {activeRecord.query}
                  </h3>
                </div>
                <span className="text-xs font-mono text-slate-400">{activeRecord.modelUsed}</span>
              </div>

              <MarkdownText content={activeRecord.summary} />

              {activeRecord.sources.length > 0 && (
                <div className="pt-4 border-t border-slate-800/80 space-y-3">
                  <h4 className="text-xs font-semibold text-slate-300">
                    Verified Sources ({activeRecord.sources.length})
                  </h4>
                  <div className="space-y-2">
                    {activeRecord.sources.map((src) => {
                      const isSaved = savedSources.some((s) => s.uri === src.uri);
                      return (
                        <div
                          key={src.uri}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#040814]/80 border border-slate-800"
                        >
                          <a
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-w-0 flex-1 flex items-center gap-2 text-xs text-cyan-300 hover:text-cyan-200"
                          >
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{src.title}</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => toggleSaveSource(src, activeRecord.query)}
                            className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-cyan-300 shrink-0 cursor-pointer"
                          >
                            {isSaved ? (
                              <>
                                <BookmarkCheck className="w-3.5 h-3.5 text-cyan-400" />
                                <span className="text-cyan-300">Saved</span>
                              </>
                            ) : (
                              <>
                                <Bookmark className="w-3.5 h-3.5" />
                                <span>Save</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* Right Panel: History & Saved Sources */}
        <aside className="lg:col-span-4 shan-surface rounded-2xl p-5 flex flex-col space-y-4">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#040814] border border-slate-800">
            <button
              type="button"
              onClick={() => setRightTab('history')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                rightTab === 'history' ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-white'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>History ({researchHistory.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setRightTab('saved')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                rightTab === 'saved' ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Saved ({savedSources.length})</span>
            </button>
          </div>

          {rightTab === 'history' ? (
            researchHistory.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">No research history recorded yet.</p>
            ) : (
              <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
                {researchHistory.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveRecord(item)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      activeRecord?.id === item.id
                        ? 'bg-cyan-500/12 border-cyan-400/35'
                        : 'bg-[#040814]/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-medium text-slate-100 line-clamp-2">{item.query}</div>
                    <div className="text-[11px] font-mono text-slate-500 mt-1">
                      {item.mode === 'url' ? 'URL Brief' : 'Search'} · {item.sources.length} sources
                    </div>
                  </button>
                ))}
              </div>
            )
          ) : savedSources.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">Bookmark sources from any brief to store them here.</p>
          ) : (
            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {savedSources.map((src) => (
                <div
                  key={src.id}
                  className="p-3 rounded-xl bg-[#040814]/60 border border-slate-800 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <a
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-cyan-300 hover:underline line-clamp-2"
                    >
                      {src.title}
                    </a>
                    <button
                      type="button"
                      onClick={() => removeSavedSource(src.id)}
                      aria-label="Remove saved source"
                      className="text-slate-500 hover:text-rose-400 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {src.note && <div className="text-[11px] text-slate-400 truncate">Topic: {src.note}</div>}
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
