import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileBarChart2, Play } from 'lucide-react';
import { api } from '../services/api';
import type { SessionListItem } from '../types';

export const SessionHistory: React.FC = () => {
  const [sessions, setSessions] = useState<SessionListItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.getSessions(statusFilter ? { status: statusFilter } : undefined).then(setSessions).catch(() => {});
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Session History</h1>
          <p className="text-sm text-slate-400 mt-1">
            Review past simulation executions, resume in-progress sessions, or open Control Effectiveness Reports.
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-[#111827] border border-slate-800 text-xs text-slate-100"
        >
          <option value="">All Statuses</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="IN_PROGRESS">IN_PROGRESS</option>
        </select>
      </div>

      <div className="rounded-xl bg-[#111827] border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 bg-[#0B1120]">
                <th className="py-3 px-4">Session ID</th>
                <th className="py-3 px-4">Playbook</th>
                <th className="py-3 px-4">Learner</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Detection</th>
                <th className="py-3 px-4">Score</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {sessions.map((s) => (
                <tr key={s.session_id} className="hover:bg-slate-800/30">
                  <td className="py-3 px-4 font-mono text-cyan-400">
                    {s.session_id}
                    {s.is_demo && (
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-slate-700 text-slate-300">
                        DEMO
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-200">{s.playbook_name}</td>
                  <td className="py-3 px-4 text-slate-400">{s.learner_id}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                        s.status === 'COMPLETED'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                      }`}
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-200">
                    {s.detection_rate !== null ? `${s.detection_rate}%` : '—'}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-200">
                    {s.average_score !== null ? `${s.average_score}/100` : '—'}
                  </td>
                  <td className="py-3 px-4 text-right">
                    {s.status === 'COMPLETED' ? (
                      <button
                        onClick={() => navigate(`/reports/${s.session_id}`)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-400 font-medium"
                      >
                        <FileBarChart2 className="h-3.5 w-3.5" />
                        Report
                      </button>
                    ) : (
                      <button
                        onClick={() => navigate(`/simulation/${s.session_id}`)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#2563EB] hover:bg-blue-600 text-white font-medium"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Resume
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
