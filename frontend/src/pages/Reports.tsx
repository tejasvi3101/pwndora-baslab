import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Download, FileBarChart2, ShieldAlert } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import type { ControlReport, SessionListItem } from '../types';

export const Reports: React.FC = () => {
  const { sessionId: routeSessionId } = useParams();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<SessionListItem[]>([]);
  const [selectedId, setSelectedId] = useState(routeSessionId || '');
  const [report, setReport] = useState<ControlReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getSessions({ status: 'COMPLETED' })
      .then((list) => {
        setSessions(list);
        if (!selectedId && list.length > 0) {
          setSelectedId(list[0].session_id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    setError(null);
    api
      .getReport(selectedId)
      .then(setReport)
      .catch((e) => setError(e.message));
  }, [selectedId]);

  const donutData = report
    ? [
        { name: 'Detected', value: report.summary.correctly_detected_events, color: '#22C55E' },
        { name: 'Undetected', value: report.summary.undetected_events, color: '#EF4444' },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Control Effectiveness Reports</h1>
          <p className="text-sm text-slate-400 mt-1">
            RiskView360-ready (PS 3.1) assessment reports generated automatically upon simulation completion.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedId}
            onChange={(e) => {
              setSelectedId(e.target.value);
              navigate(`/reports/${e.target.value}`);
            }}
            className="px-3 py-2 rounded-lg bg-[#111827] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
          >
            {sessions.map((s) => (
              <option key={s.session_id} value={s.session_id}>
                {s.session_id} — {s.playbook_id} ({s.detection_rate}%)
              </option>
            ))}
          </select>
          {report && (
            <a
              href={api.exportReportUrl(report.simulation_id)}
              download
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-600 text-white text-xs font-medium transition-colors"
            >
              <Download className="h-4 w-4" />
              Export JSON
            </a>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-4 text-xs text-red-300">
          {error}
        </div>
      )}

      {!report && !error && (
        <div className="rounded-xl bg-[#111827] border border-slate-800 p-8 text-center text-sm text-slate-400">
          <FileBarChart2 className="h-8 w-8 mx-auto mb-3 text-slate-500" />
          Complete a simulation to generate a Control Effectiveness Report.
        </div>
      )}

      {report && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="rounded-xl bg-[#111827] border border-slate-800 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4 mb-4">
              <div>
                <div className="text-xs font-mono text-cyan-400">{report.report_id} · Schema v{report.schema_version}</div>
                <h2 className="text-lg font-bold text-white mt-1">{report.report_title}</h2>
                <p className="text-xs text-slate-400 mt-1">
                  {report.playbook_id}: {report.playbook_name} · Learner: {report.learner_id}
                </p>
              </div>
              <div className="text-right text-xs text-slate-400">
                <div>Target: <span className="text-cyan-400">{report.integration_target}</span></div>
                <div className="mt-1 font-mono">Generated: {new Date(report.generated_at).toLocaleString()}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-3 rounded-lg bg-[#0B1120] border border-slate-800">
                <div className="text-[11px] text-slate-400">Detection Rate</div>
                <div className="text-2xl font-bold text-emerald-400 mt-1">{report.summary.detection_rate}%</div>
              </div>
              <div className="p-3 rounded-lg bg-[#0B1120] border border-slate-800">
                <div className="text-[11px] text-slate-400">Technique Accuracy</div>
                <div className="text-2xl font-bold text-blue-400 mt-1">{report.summary.technique_accuracy}%</div>
              </div>
              <div className="p-3 rounded-lg bg-[#0B1120] border border-slate-800">
                <div className="text-[11px] text-slate-400">Response Accuracy</div>
                <div className="text-2xl font-bold text-cyan-400 mt-1">{report.summary.response_accuracy}%</div>
              </div>
              <div className="p-3 rounded-lg bg-[#0B1120] border border-slate-800">
                <div className="text-[11px] text-slate-400">Overall Score</div>
                <div className="text-2xl font-bold text-white mt-1">{report.summary.overall_score}/100</div>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl bg-[#111827] border border-slate-800 p-5">
              <h3 className="text-sm font-semibold text-white mb-4">Detection Outcome Breakdown</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={donutData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={80} paddingAngle={4}>
                      {donutData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#0B1120', borderColor: '#1F2937', color: '#F8FAFC' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl bg-[#111827] border border-slate-800 p-5">
              <h3 className="text-sm font-semibold text-white mb-4">Score by Technique</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.technique_results}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
                    <XAxis dataKey="technique_id" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={11} domain={[0, 100]} />
                    <Tooltip contentStyle={{ backgroundColor: '#0B1120', borderColor: '#1F2937', color: '#F8FAFC' }} />
                    <Bar dataKey="score" name="Step Score" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Per-Technique Table */}
          <div className="rounded-xl bg-[#111827] border border-slate-800 p-5">
            <h3 className="text-sm font-semibold text-white mb-4">Per-Technique Detection Results</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-3">Step</th>
                    <th className="py-2 px-3">ATT&amp;CK ID</th>
                    <th className="py-2 px-3">Technique</th>
                    <th className="py-2 px-3">Detection</th>
                    <th className="py-2 px-3">Indicator</th>
                    <th className="py-2 px-3">Response</th>
                    <th className="py-2 px-3">Sigma Ref</th>
                    <th className="py-2 pl-3">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {report.technique_results.map((t) => (
                    <tr key={t.step_number}>
                      <td className="py-3 pr-3 font-mono">{t.step_number}</td>
                      <td className="py-3 px-3 font-mono text-cyan-400">{t.technique_id}</td>
                      <td className="py-3 px-3 text-slate-200">{t.technique_name}</td>
                      <td className="py-3 px-3">
                        <span className={t.detection_success ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'}>
                          {t.detection_success ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td className="py-3 px-3">{t.indicator_identified ? 'Recognized' : 'Missed'}</td>
                      <td className="py-3 px-3">{t.response_correct ? 'Correct' : 'Suboptimal'}</td>
                      <td className="py-3 px-3 font-mono text-slate-400">{t.sigma_reference}</td>
                      <td className="py-3 pl-3 font-mono text-white">{t.score}/{t.max_score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Control Gaps & Recommendations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl bg-[#111827] border border-slate-800 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldAlert className="h-4 w-4 text-amber-400" />
                Training-Derived Control Gaps
              </div>
              {report.control_gaps.length === 0 ? (
                <p className="text-xs text-emerald-400">No training control gaps identified in this run.</p>
              ) : (
                report.control_gaps.map((g, i) => (
                  <div key={i} className="p-3 rounded-lg bg-[#0B1120] border border-slate-800 text-xs">
                    <div className="font-semibold text-amber-300">{g.category}</div>
                    <div className="text-slate-400 mt-1">Affected: {g.affected_techniques.join(', ')}</div>
                    <div className="text-[11px] text-slate-500 mt-1">{g.training_note}</div>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-xl bg-[#111827] border border-slate-800 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-white">Defensive Recommendations</h3>
              <ul className="space-y-2 text-xs text-slate-300 list-disc list-inside">
                {report.recommendations.map((rec, i) => (
                  <li key={i} className="leading-relaxed">{rec}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
