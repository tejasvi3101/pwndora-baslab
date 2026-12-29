import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Code2, Copy, Check, ShieldAlert, Search } from 'lucide-react';
import type { SyntheticLogEvent } from '../../types';

const severityBadge = (sev: string) => {
  const s = sev.toLowerCase();
  if (s === 'critical') return 'bg-red-500/15 text-red-400 border-red-500/30';
  if (s === 'high') return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
  if (s === 'medium') return 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30';
  return 'bg-slate-500/15 text-slate-300 border-slate-500/30';
};

export const SiemLogViewer: React.FC<{
  events: SyntheticLogEvent[];
  notice?: string;
}> = ({ events, notice }) => {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Record<number, boolean>>({ 0: true });
  const [jsonView, setJsonView] = useState<Record<number, boolean>>({});
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const filtered = events.filter((ev) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      ev.summary.toLowerCase().includes(q) ||
      ev.hostname.toLowerCase().includes(q) ||
      ev.username.toLowerCase().includes(q) ||
      String(ev.event_id).includes(q) ||
      ev.source.toLowerCase().includes(q) ||
      JSON.stringify(ev.fields).toLowerCase().includes(q)
    );
  });

  const handleCopy = (ev: SyntheticLogEvent, idx: number) => {
    navigator.clipboard.writeText(JSON.stringify(ev, null, 2));
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  return (
    <div className="rounded-xl bg-[#0B1120] border border-slate-800 overflow-hidden">
      {/* Banner */}
      <div className="px-4 py-2.5 bg-amber-500/10 border-b border-amber-500/20 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-300 tracking-wide">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          {notice || 'SYNTHETIC TRAINING TELEMETRY – NOT LIVE SYSTEM DATA.'}
        </div>
        <span className="text-[11px] font-mono text-amber-200/80">
          {events.length} event{events.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Search Bar */}
      <div className="p-3 border-b border-slate-800 flex items-center gap-2 bg-[#111827]/60">
        <Search className="h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter events by Event ID, host, user, or field value..."
          className="w-full bg-transparent text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
        />
      </div>

      {/* Events */}
      <div className="divide-y divide-slate-800">
        {filtered.map((ev, idx) => {
          const isOpen = !!expanded[idx];
          const isJson = !!jsonView[idx];
          return (
            <div key={`${ev.event_id}-${idx}`} className="bg-[#0B1120]">
              <div
                onClick={() => setExpanded((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                className="px-4 py-3 flex items-start justify-between gap-3 cursor-pointer hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-cyan-400">
                        Event ID {ev.event_id}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                        {ev.source}
                      </span>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded border font-medium ${severityBadge(
                          ev.severity,
                        )}`}
                      >
                        {ev.severity}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">{ev.timestamp}</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-200 font-medium">{ev.summary}</p>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400 font-mono">
                      <span>Host: {ev.hostname}</span>
                      <span>User: {ev.username}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => setJsonView((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                    className={`p-1.5 rounded text-xs flex items-center gap-1 border transition-colors ${
                      isJson
                        ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                        : 'text-slate-400 hover:text-white border-transparent hover:bg-slate-800'
                    }`}
                    title="Toggle JSON view"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleCopy(ev, idx)}
                    className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    title="Copy evidence JSON"
                  >
                    {copiedIdx === idx ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="px-4 pb-4 pt-1 pl-10">
                  {isJson ? (
                    <pre className="p-3 rounded-lg bg-[#050911] border border-slate-800 text-xs font-mono text-cyan-200 overflow-x-auto">
                      {JSON.stringify(ev, null, 2)}
                    </pre>
                  ) : (
                    <div className="rounded-lg bg-[#111827] border border-slate-800 overflow-hidden">
                      <table className="w-full text-xs">
                        <tbody className="divide-y divide-slate-800/70">
                          {Object.entries(ev.fields).map(([key, val]) => (
                            <tr key={key}>
                              <td className="py-2 px-3 w-44 font-mono text-slate-400 align-top">
                                {key}
                              </td>
                              <td className="py-2 px-3 font-mono text-slate-200 break-all">
                                {String(val)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="p-6 text-center text-xs text-slate-400">
            No synthetic events match your filter.
          </div>
        )}
      </div>
    </div>
  );
};
