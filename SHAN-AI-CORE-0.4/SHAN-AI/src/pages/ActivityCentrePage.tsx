import React, { useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import { useShan } from '../context/ShanContext';
import { ActivityCategory } from '../types/shan';

type ActivityFilter = 'all' | ActivityCategory;

export const ActivityCentrePage: React.FC = () => {
  const { activity, clearActivity } = useShan();
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const [search, setSearch] = useState('');

  const filtered = activity.filter((ev) => {
    const matchesCat = filter === 'all' ? true : ev.category === filter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q || ev.title.toLowerCase().includes(q) || ev.detail.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(activity, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shan-activity-log-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const severityLabel = (sev: 'info' | 'success' | 'warning' | 'error') => {
    switch (sev) {
      case 'success':
        return 'text-emerald-400';
      case 'warning':
        return 'text-amber-300';
      case 'error':
        return 'text-rose-400';
      default:
        return 'text-cyan-300';
    }
  };

  return (
    <div className="space-y-6">
      <section className="shan-surface rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'All Events' },
              { id: 'assistant', label: 'Assistant Actions' },
              { id: 'task', label: 'Task History' },
              { id: 'connection', label: 'Connection Events' },
              { id: 'security', label: 'Security Events' },
              { id: 'approval', label: 'Approval History' },
            ] as Array<{ id: ActivityFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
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
              placeholder="Search activity..."
              className="h-9 pl-8 pr-3 rounded-lg bg-[#040814] border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="h-9 px-3.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 hover:border-cyan-400/40 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          {activity.length > 0 && (
            <button
              type="button"
              onClick={clearActivity}
              className="h-9 px-3.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-400 hover:text-rose-300 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </section>

      <section className="shan-surface rounded-2xl p-6">
        {filtered.length === 0 ? (
          <p className="text-sm text-slate-500 py-10 text-center">No activity events match this view.</p>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {filtered.map((ev) => (
              <div key={ev.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-white">{ev.title}</span>
                    <span className={`text-xs font-mono capitalize ${severityLabel(ev.severity)}`}>
                      · {ev.category}
                    </span>
                    {ev.isSimulated && (
                      <span className="text-xs text-amber-300">· Simulated Sample</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{ev.detail}</p>
                </div>
                <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
                  {new Date(ev.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
