import React, { useState } from 'react';
import { CheckCircle2, Plus, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { useShan } from '../context/ShanContext';
import { MemoryCategory } from '../types/shan';

export const MemoryPage: React.FC = () => {
  const { memories, addMemory, updateMemory, deleteMemory, settings, updateSettings } = useShan();

  const [categoryFilter, setCategoryFilter] = useState<'all' | MemoryCategory>('all');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<MemoryCategory>('approved');

  const filtered = memories.filter((m) => {
    const matchesCat = categoryFilter === 'all' ? true : m.category === categoryFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q || m.title.toLowerCase().includes(q) || m.content.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    addMemory({
      title: title.trim(),
      content: content.trim(),
      category,
      approved: category === 'approved' || category === 'preference',
      source: 'Manual Entry',
    });
    setTitle('');
    setContent('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <section className="shan-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              SHAN Memory & Context Store
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Approved memories and preferences are injected into AI Chat and Voice sessions when enabled.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.injectApprovedMemories}
                onChange={(e) => updateSettings({ injectApprovedMemories: e.target.checked })}
                className="accent-cyan-400 w-4 h-4"
              />
              <span>Use Approved Memories in Prompts</span>
            </label>
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="h-9 px-4 rounded-lg bg-cyan-500 text-slate-950 text-xs font-medium hover:bg-cyan-400 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Memory</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'All Memories' },
                { id: 'approved', label: 'Approved Memories' },
                { id: 'preference', label: 'Saved Preferences' },
                { id: 'conversation', label: 'Conversation Memory' },
              ] as Array<{ id: 'all' | MemoryCategory; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  categoryFilter === tab.id
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/35'
                    : 'bg-[#040814] text-slate-400 border border-slate-800 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search memory history..."
              className="h-9 pl-8 pr-3 rounded-lg bg-[#040814] border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>
        </div>
      </section>

      {showAdd && (
        <form onSubmit={handleAdd} className="shan-surface-elevated rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-white">Store New Memory</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Memory title (e.g. Coding Stack Preference)"
              className="h-10 px-3.5 rounded-lg bg-[#040814] border border-slate-800 text-sm text-white focus:outline-none focus:border-cyan-400"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MemoryCategory)}
              className="h-10 px-3 rounded-lg bg-[#040814] border border-slate-800 text-xs text-slate-200"
            >
              <option value="approved">Approved Memory</option>
              <option value="preference">Saved Preference</option>
              <option value="conversation">Conversation Memory</option>
            </select>
          </div>
          <textarea
            rows={3}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Fact, preference, or context SHAN should remember..."
            className="w-full p-3.5 rounded-lg bg-[#040814] border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-400"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 rounded-lg text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 text-xs font-medium hover:bg-cyan-400 cursor-pointer"
            >
              Save Memory
            </button>
          </div>
        </form>
      )}

      {/* Memory Cards */}
      {filtered.length === 0 ? (
        <div className="shan-surface rounded-2xl p-12 text-center text-sm text-slate-500">
          No memory entries match your search or category filter.
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((mem) => (
            <article key={mem.id} className="shan-surface rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-white">{mem.title}</h3>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      <span className="capitalize">{mem.category}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>{mem.source}</span>
                      {mem.isSimulated && (
                        <>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span className="text-amber-300">Simulated Sample</span>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteMemory(mem.id)}
                    aria-label={`Delete ${mem.title}`}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-900 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{mem.content}</p>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="font-mono text-slate-500">
                  {new Date(mem.createdAt).toLocaleDateString()}
                </span>
                <button
                  type="button"
                  onClick={() => updateMemory(mem.id, { approved: !mem.approved })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-medium cursor-pointer ${
                    mem.approved
                      ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-300'
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  {mem.approved ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Approved for Context</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
};
