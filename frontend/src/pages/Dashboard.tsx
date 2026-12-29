import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Target,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import type { DashboardStats } from '../types';

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .getDashboardStats()
      .then(setStats)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400 text-sm">
        Loading Security Operations Overview...
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-6 text-sm text-red-300">
        <div className="font-semibold mb-1">Unable to load dashboard metrics</div>
        <p className="text-xs opacity-90">{error || 'Ensure the FastAPI backend is running on port 8000.'}</p>
      </div>
    );
  }

  const cards = [
    { label: 'Total Playbooks', value: stats.cards.total_playbooks, icon: BookOpen, color: 'text-blue-400' },
    { label: 'Total Sessions', value: stats.cards.total_sessions, icon: Activity, color: 'text-cyan-400' },
    { label: 'Completed Simulations', value: stats.cards.completed_sessions, icon: CheckCircle2, color: 'text-emerald-400' },
    { label: 'Avg Detection Rate', value: `${stats.cards.average_detection_rate}%`, icon: Target, color: 'text-blue-400' },
    { label: 'Correct Response Rate', value: `${stats.cards.correct_response_rate}%`, icon: ShieldCheck, color: 'text-emerald-400' },
    { label: 'Missed Indicators', value: stats.cards.missed_indicators, icon: AlertTriangle, color: 'text-amber-400' },
    { label: 'Identified Control Gaps', value: stats.cards.identified_control_gaps, icon: ShieldAlert, color: 'text-red-400' },
    { label: 'Avg Simulation Score', value: `${stats.cards.average_simulation_score}/100`, icon: Award, color: 'text-cyan-400' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Security Operations Overview</h1>
          <p className="text-sm text-slate-400 mt-1">
            Monitor simulation performance, detection effectiveness, and security-control gaps.
          </p>
        </div>
        <button
          onClick={() => navigate('/playbooks')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-600 text-white text-sm font-medium transition-colors"
        >
          Launch Training Playbook
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rounded-xl bg-[#111827] border border-slate-800 p-5 hover:border-slate-700 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                  {c.label}
                </span>
                <Icon className={`h-4 w-4 ${c.color}`} />
              </div>
              <div className="mt-3 text-2xl font-bold text-white">{c.value}</div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-[#111827] border border-slate-800 p-5">
          <h2 className="text-sm font-semibold text-white mb-4">Detection Performance Trend</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.detection_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
                <XAxis dataKey="session_id" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={11} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0B1120', borderColor: '#1F2937', color: '#F8FAFC' }}
                />
                <Line type="monotone" dataKey="detection_rate" name="Detection %" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="response_accuracy" name="Response %" stroke="#06B6D4" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-[#111827] border border-slate-800 p-5">
          <h2 className="text-sm font-semibold text-white mb-4">Technique Detection Accuracy (%)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.technique_performance.slice(0, 8)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
                <XAxis dataKey="technique_id" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={11} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0B1120', borderColor: '#1F2937', color: '#F8FAFC' }}
                />
                <Bar dataKey="detection_rate" name="Detection %" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Gap Overview + Playbook Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-xl bg-[#111827] border border-slate-800 p-5">
          <h2 className="text-sm font-semibold text-white mb-4">Security Control Gap Overview</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg bg-[#0B1120] border border-slate-800">
              <span className="text-xs text-slate-300">Undetected Events</span>
              <span className="text-sm font-bold text-red-400">{stats.gap_overview.undetected_events}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-[#0B1120] border border-slate-800">
              <span className="text-xs text-slate-300">Missed Indicators</span>
              <span className="text-sm font-bold text-amber-400">{stats.gap_overview.missed_indicators}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-[#0B1120] border border-slate-800">
              <span className="text-xs text-slate-300">Response Weaknesses</span>
              <span className="text-sm font-bold text-cyan-400">{stats.gap_overview.response_weaknesses}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl bg-[#111827] border border-slate-800 p-5 overflow-hidden">
          <h2 className="text-sm font-semibold text-white mb-4">Playbook Performance</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-4">Playbook</th>
                  <th className="py-2 px-3">Executions</th>
                  <th className="py-2 px-3">Avg Score</th>
                  <th className="py-2 pl-3">Avg Detection Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {stats.playbook_performance.map((pb) => (
                  <tr key={pb.playbook_id} className="hover:bg-slate-800/30">
                    <td className="py-3 pr-4">
                      <div className="font-medium text-slate-100">{pb.playbook_name}</div>
                      <div className="text-[11px] font-mono text-slate-400">{pb.playbook_id}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-200">{pb.executions}</td>
                    <td className="py-3 px-3 font-mono text-cyan-400">{pb.average_score}/100</td>
                    <td className="py-3 pl-3">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                        {pb.average_detection_rate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recent Simulation Activity */}
      <div className="rounded-xl bg-[#111827] border border-slate-800 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-white">Recent Simulation Activity</h2>
          <button
            onClick={() => navigate('/history')}
            className="text-xs text-blue-400 hover:text-blue-300 font-medium"
          >
            View All History
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-3">Simulation ID</th>
                <th className="py-2 px-3">Playbook</th>
                <th className="py-2 px-3">Learner</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3">Detection</th>
                <th className="py-2 pl-3">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {stats.recent_activity.map((item) => (
                <tr key={item.session_id} className="hover:bg-slate-800/30">
                  <td className="py-3 pr-3 font-mono text-cyan-400">
                    {item.session_id}
                    {item.is_demo && (
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-slate-700 text-slate-300">
                        DEMO
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-slate-200">{item.playbook_name}</td>
                  <td className="py-3 px-3 text-slate-400">{item.learner_id}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                        item.status === 'COMPLETED'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-slate-200">
                    {item.detection_rate !== null ? `${item.detection_rate}%` : '—'}
                  </td>
                  <td className="py-3 pl-3 font-mono text-slate-200">
                    {item.average_score !== null ? `${item.average_score}/100` : '—'}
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
