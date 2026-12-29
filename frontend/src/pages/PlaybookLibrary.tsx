import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Layers, Play, Search, Target } from 'lucide-react';
import { api } from '../services/api';
import type { PlaybookSummary } from '../types';

export const PlaybookLibrary: React.FC = () => {
  const [playbooks, setPlaybooks] = useState<PlaybookSummary[]>([]);
  const [search, setSearch] = useState('');
  const [startingId, setStartingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .getPlaybooks()
      .then(setPlaybooks)
      .catch((e) => setError(e.message));
  }, []);

  const filtered = playbooks.filter((pb) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      pb.name.toLowerCase().includes(q) ||
      pb.category.toLowerCase().includes(q) ||
      pb.description.toLowerCase().includes(q) ||
      pb.tactics.some((t) => t.toLowerCase().includes(q))
    );
  });

  const handleStart = async (playbookId: string) => {
    setStartingId(playbookId);
    setError(null);
    try {
      const res = await api.startSession(playbookId, 'analyst.soc');
      localStorage.setItem('pwndora_active_session', res.session_id);
      navigate(`/simulation/${res.session_id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to start simulation.');
    } finally {
      setStartingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">BAS Playbook Library</h1>
          <p className="text-sm text-slate-400 mt-1">
            Select a structured Breach &amp; Attack Simulation training playbook to begin investigation.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search playbooks or tactics..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#111827] border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {filtered.map((pb) => (
          <div
            key={pb.id}
            className="rounded-xl bg-[#111827] border border-slate-800 flex flex-col overflow-hidden hover:border-blue-500/50 transition-colors"
          >
            <div className="p-6 flex-1 flex flex-col">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/30">
                  {pb.id}
                </span>
                <span className="text-xs px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-500/30 font-medium">
                  {pb.difficulty}
                </span>
              </div>

              <h2 className="text-lg font-semibold text-white">{pb.name}</h2>
              <p className="text-xs text-cyan-400 font-medium mt-1">{pb.category}</p>
              <p className="text-sm text-slate-400 mt-3 leading-relaxed">{pb.description}</p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {pb.tactics.map((tac) => (
                  <span
                    key={tac}
                    className="text-[11px] px-2 py-0.5 rounded bg-[#0B1120] text-slate-300 border border-slate-700"
                  >
                    {tac}
                  </span>
                ))}
              </div>

              <div className="mt-5 pt-4 border-t border-slate-800">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 mb-2">
                  <Target className="h-3.5 w-3.5 text-cyan-400" />
                  Learning Objectives
                </div>
                <ul className="space-y-1.5 text-xs text-slate-400 list-disc list-inside">
                  {pb.objectives.slice(0, 3).map((obj, idx) => (
                    <li key={idx}>{obj}</li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 flex items-center justify-between text-xs text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5" />
                  {pb.total_steps} Sequential Steps
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  {pb.estimated_duration}
                </span>
              </div>
            </div>

            <div className="p-4 bg-[#0B1120] border-t border-slate-800">
              <button
                onClick={() => handleStart(pb.id)}
                disabled={startingId === pb.id}
                className="w-full py-2.5 px-4 rounded-lg bg-[#2563EB] hover:bg-blue-600 disabled:opacity-60 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <Play className="h-4 w-4" />
                {startingId === pb.id ? 'Starting Simulation...' : 'Start Simulation'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
