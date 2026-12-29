import React, { useEffect, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { api } from '../services/api';
import type { MitreTechnique } from '../types';

export const AttackExplorer: React.FC = () => {
  const [techniques, setTechniques] = useState<MitreTechnique[]>([]);
  const [search, setSearch] = useState('');
  const [tacticFilter, setTacticFilter] = useState('');

  useEffect(() => {
    api.getMitreTechniques(search || undefined, tacticFilter || undefined).then(setTechniques).catch(() => {});
  }, [search, tacticFilter]);

  const tactics = [
    '',
    'Initial Access',
    'Execution',
    'Persistence',
    'Privilege Escalation',
    'Defense Evasion',
    'Credential Access',
    'Discovery',
    'Lateral Movement',
    'Collection',
    'Command and Control',
    'Exfiltration',
    'Impact',
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">MITRE ATT&amp;CK Explorer</h1>
        <p className="text-sm text-slate-400 mt-1">
          Searchable Enterprise ATT&amp;CK technique reference powering detection validation across all playbooks.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by technique ID (e.g., T1059.001), name, or description..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#111827] border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
        <select
          value={tacticFilter}
          onChange={(e) => setTacticFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#111827] border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
        >
          <option value="">All Tactics</option>
          {tactics.filter(Boolean).map((tac) => (
            <option key={tac} value={tac}>
              {tac}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {techniques.map((t) => (
          <div
            key={t.technique_id}
            className="rounded-xl bg-[#111827] border border-slate-800 p-5 hover:border-slate-700 transition-colors flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/30">
                    {t.technique_id}
                  </span>
                  {t.tactics.map((tac) => (
                    <span
                      key={tac}
                      className="text-[11px] px-2 py-0.5 rounded bg-[#0B1120] text-cyan-300 border border-slate-700"
                    >
                      {tac}
                    </span>
                  ))}
                </div>
                <a
                  href={t.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-400 hover:text-blue-400"
                  title="Open official MITRE ATT&CK page"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
              <h2 className="text-base font-semibold text-white mt-2">{t.name}</h2>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{t.description}</p>
              <div className="mt-3 pt-3 border-t border-slate-800 text-xs">
                <span className="text-slate-400 font-medium">Detection: </span>
                <span className="text-slate-300">{t.detection_info}</span>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {t.data_sources.map((ds) => (
                <span
                  key={ds}
                  className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300"
                >
                  {ds}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
