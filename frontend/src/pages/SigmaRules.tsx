import React, { useEffect, useState } from 'react';
import { ExternalLink, Shield } from 'lucide-react';
import { api } from '../services/api';
import type { SigmaRule } from '../types';

export const SigmaRules: React.FC = () => {
  const [rules, setRules] = useState<SigmaRule[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.getSigmaRules().then(setRules).catch(() => {});
  }, []);

  const filtered = rules.filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.id.toLowerCase().includes(q) ||
      r.title.toLowerCase().includes(q) ||
      r.related_technique_id.toLowerCase().includes(q) ||
      r.log_source.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Sigma Detection Rules</h1>
          <p className="text-sm text-slate-400 mt-1">
            Detection rule logic mapped to training scenarios and MITRE ATT&amp;CK techniques.
          </p>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by ID, technique, or log source..."
          className="w-full sm:w-72 px-3 py-2 rounded-lg bg-[#111827] border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
        />
      </div>

      <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 px-4 py-2.5 text-xs text-amber-300">
        Note: Entries without an official published rule ID are explicitly labelled as{' '}
        <strong>ILLUSTRATIVE TRAINING DETECTION LOGIC – NOT AN OFFICIAL SIGMA RULE.</strong>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((rule) => (
          <div key={rule.id} className="rounded-xl bg-[#111827] border border-slate-800 p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Shield className="h-4 w-4 text-cyan-400" />
                <span className="font-mono text-xs font-semibold text-white">{rule.id}</span>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/30">
                  {rule.related_technique_id}
                </span>
              </div>
              <a
                href={rule.reference_url}
                target="_blank"
                rel="noreferrer"
                className="text-slate-400 hover:text-blue-400"
                title="SigmaHQ reference"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
            <h2 className="text-sm font-semibold text-white">{rule.title}</h2>
            <p className="text-xs text-slate-400 leading-relaxed">{rule.detection_purpose}</p>
            <div className="text-[11px] text-slate-300">
              <span className="text-slate-500">Log Source:</span> {rule.log_source}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {rule.relevant_fields.map((f) => (
                <span key={f} className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#0B1120] text-cyan-300 border border-slate-800">
                  {f}
                </span>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-800 text-[10px] font-medium text-amber-300/90">
              {rule.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
