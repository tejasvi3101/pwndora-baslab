import React, { useEffect, useState } from 'react';
import { GitCompare, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../services/api';
import type { ComparisonResult, SessionListItem } from '../types';

export const Comparison: React.FC = () => {
  const [sessions, setSessions] = useState<SessionListItem[]>([]);
  const [runA, setRunA] = useState('');
  const [runB, setRunB] = useState('');
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getSessions({ status: 'COMPLETED' }).then((list) => {
      setSessions(list);
      const pb01 = list.filter((s) => s.playbook_id === 'PB-01');
      if (pb01.length >= 2) {
        setRunA(pb01[1].session_id);
        setRunB(pb01[0].session_id);
      } else if (list.length >= 2) {
        setRunA(list[1].session_id);
        setRunB(list[0].session_id);
      }
    });
  }, []);

  const handleCompare = async () => {
    if (!runA || !runB) return;
    setError(null);
    try {
      const res = await api.compareSessions(runA, runB);
      setResult(res);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Unable to compare selected runs.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Playbook Comparison Mode</h1>
        <p className="text-sm text-slate-400 mt-1">
          Compare two completed runs of the same playbook to track detection and response improvement.
        </p>
      </div>

      <div className="rounded-xl bg-[#111827] border border-slate-800 p-5 flex flex-col md:flex-row gap-4 items-end">
        <div className="flex-1 w-full">
          <label className="block text-xs font-medium text-slate-400 mb-1.5">Baseline Run (Run A)</label>
          <select
            value={runA}
            onChange={(e) => setRunA(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-slate-100"
          >
            <option value="">Select Run A...</option>
            {sessions.map((s) => (
              <option key={s.session_id} value={s.session_id}>
                {s.session_id} — {s.playbook_id} ({s.detection_rate}%)
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1 w-full">
          <label className="block text-xs font-medium text-slate-400 mb-1.5">Comparison Run (Run B)</label>
          <select
            value={runB}
            onChange={(e) => setRunB(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-slate-100"
          >
            <option value="">Select Run B...</option>
            {sessions.map((s) => (
              <option key={s.session_id} value={s.session_id}>
                {s.session_id} — {s.playbook_id} ({s.detection_rate}%)
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={handleCompare}
          className="px-5 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-600 text-white text-sm font-medium inline-flex items-center gap-2 shrink-0"
        >
          <GitCompare className="h-4 w-4" />
          Compare Runs
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-300">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl bg-[#111827] border border-slate-800 p-5">
              <div className="text-xs text-slate-400">Detection Rate Delta</div>
              <div className="mt-2 flex items-center gap-2 text-2xl font-bold text-white">
                {result.trend === 'IMPROVED' && <TrendingUp className="h-5 w-5 text-emerald-400" />}
                {result.trend === 'DECLINED' && <TrendingDown className="h-5 w-5 text-red-400" />}
                {result.trend === 'UNCHANGED' && <Minus className="h-5 w-5 text-slate-400" />}
                {result.detection_improvement > 0 ? `+${result.detection_improvement}%` : `${result.detection_improvement}%`}
              </div>
              <div className="text-xs text-slate-400 mt-1">Status: {result.trend}</div>
            </div>
            <div className="rounded-xl bg-[#111827] border border-slate-800 p-5">
              <div className="text-xs text-slate-400">Overall Score Delta</div>
              <div className="mt-2 text-2xl font-bold text-cyan-400">
                {result.score_improvement > 0 ? `+${result.score_improvement}` : result.score_improvement}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                {result.run_a.summary.overall_score} → {result.run_b.summary.overall_score}
              </div>
            </div>
            <div className="rounded-xl bg-[#111827] border border-slate-800 p-5">
              <div className="text-xs text-slate-400">Response Accuracy Delta</div>
              <div className="mt-2 text-2xl font-bold text-blue-400">
                {result.response_improvement > 0 ? `+${result.response_improvement}%` : `${result.response_improvement}%`}
              </div>
              <div className="text-xs text-slate-400 mt-1">
                {result.run_a.summary.response_accuracy}% → {result.run_b.summary.response_accuracy}%
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#111827] border border-slate-800 p-5">
            <h2 className="text-sm font-semibold text-white mb-4">Run A vs Run B Score by Technique</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={result.technique_comparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
                  <XAxis dataKey="technique_id" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={11} domain={[0, 100]} />
                  <Tooltip contentStyle={{ backgroundColor: '#0B1120', borderColor: '#1F2937', color: '#F8FAFC' }} />
                  <Legend />
                  <Bar dataKey="run_a_score" name="Run A Score" fill="#64748B" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="run_b_score" name="Run B Score" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <p className="text-xs text-slate-500">{result.note}</p>
        </div>
      )}
    </div>
  );
};
