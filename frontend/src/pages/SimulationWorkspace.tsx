import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  FileBarChart2,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { api } from '../services/api';
import { SiemLogViewer } from '../components/simulation/SiemLogViewer';
import type { CurrentEventResponse, DecisionFeedback, MitreTechnique } from '../types';

export const SimulationWorkspace: React.FC = () => {
  const { sessionId: routeSessionId } = useParams();
  const navigate = useNavigate();
  const sessionId = routeSessionId || localStorage.getItem('pwndora_active_session') || '';

  const [eventData, setEventData] = useState<CurrentEventResponse | null>(null);
  const [techniques, setTechniques] = useState<MitreTechnique[]>([]);
  const [selectedTech, setSelectedTech] = useState('');
  const [selectedIndicator, setSelectedIndicator] = useState('');
  const [selectedResponse, setSelectedResponse] = useState('');
  const [feedback, setFeedback] = useState<DecisionFeedback | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadCurrent = async (sid: string) => {
    setLoading(true);
    setError(null);
    try {
      const ev = await api.getCurrentEvent(sid);
      setEventData(ev);
      setSelectedTech('');
      setSelectedIndicator('');
      setSelectedResponse('');
      setFeedback(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Unable to load current simulation step.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.getMitreTechniques().then(setTechniques).catch(() => {});
  }, []);

  useEffect(() => {
    if (!sessionId) {
      setLoading(false);
      return;
    }
    loadCurrent(sessionId);
  }, [sessionId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventData || !selectedTech || !selectedIndicator || !selectedResponse) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.submitDecision(eventData.session_id, {
        step_number: eventData.step_number,
        technique_id: selectedTech,
        detection_indicator: selectedIndicator,
        defensive_response: selectedResponse,
      });
      setFeedback(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!sessionId) {
    return (
      <div className="rounded-xl bg-[#111827] border border-slate-800 p-8 text-center">
        <h2 className="text-lg font-semibold text-white">No Active Simulation Session</h2>
        <p className="text-sm text-slate-400 mt-2">
          Start a training playbook from the BAS Playbook Library to launch a step-by-step simulation.
        </p>
        <button
          onClick={() => navigate('/playbooks')}
          className="mt-5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-600 text-white text-sm font-medium"
        >
          Go to Playbook Library
        </button>
      </div>
    );
  }

  if (loading) {
    return <div className="text-sm text-slate-400 p-8">Loading simulation workspace...</div>;
  }

  if (error && !eventData) {
    return (
      <div className="rounded-xl bg-[#111827] border border-slate-800 p-6 space-y-4">
        <div className="text-sm text-amber-300">{error}</div>
        <div className="flex gap-3">
          <button
            onClick={() => navigate(`/reports/${sessionId}`)}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium inline-flex items-center gap-2"
          >
            <FileBarChart2 className="h-4 w-4" />
            View Control Effectiveness Report
          </button>
          <button
            onClick={() => navigate('/playbooks')}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium"
          >
            Back to Playbooks
          </button>
        </div>
      </div>
    );
  }

  if (!eventData) return null;

  return (
    <div className="space-y-6">
      {/* Workspace Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/30">
              {eventData.session_id}
            </span>
            <span className="font-mono text-xs text-slate-400">{eventData.playbook_id}</span>
          </div>
          <h1 className="text-xl font-bold text-white mt-1">{eventData.playbook_name}</h1>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-400">Progress</div>
          <div className="text-sm font-semibold text-cyan-400">
            Step {eventData.current_step} of {eventData.total_steps}
          </div>
        </div>
      </div>

      {/* 3-Column Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Progress Steps */}
        <div className="xl:col-span-2 rounded-xl bg-[#111827] border border-slate-800 p-4 space-y-2 h-fit">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Stages
          </div>
          {Array.from({ length: eventData.total_steps }, (_, i) => {
            const stepNum = i + 1;
            const done = stepNum < eventData.current_step || (feedback?.session_completed && stepNum === eventData.current_step);
            const active = stepNum === eventData.current_step && !feedback?.session_completed;
            return (
              <div
                key={stepNum}
                className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs font-medium ${
                  done
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : active
                    ? 'bg-blue-500/15 border-blue-500/40 text-blue-300'
                    : 'bg-[#0B1120] border-slate-800 text-slate-500'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : active ? (
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-400 shrink-0 ml-0.5 mr-0.5" />
                ) : (
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>Stage {stepNum}</span>
              </div>
            );
          })}
        </div>

        {/* Center: Scenario + SIEM Log Viewer */}
        <div className="xl:col-span-6 space-y-4">
          <div className="rounded-xl bg-[#111827] border border-slate-800 p-5">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-xs px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 font-medium">
                Tactic: {eventData.tactic_hint}
              </span>
              <span className="text-xs text-slate-400">{eventData.event_source}</span>
            </div>
            <h2 className="text-sm font-semibold text-white mb-2">Scenario Context</h2>
            <p className="text-sm text-slate-300 leading-relaxed">{eventData.scenario_description}</p>
          </div>

          <SiemLogViewer
            events={eventData.synthetic_log_evidence}
            notice={eventData.synthetic_notice}
          />
        </div>

        {/* Right: Detection Form */}
        <div className="xl:col-span-4 rounded-xl bg-[#111827] border border-slate-800 p-5 h-fit">
          <h2 className="text-sm font-semibold text-white mb-1">Detection &amp; Response Decision</h2>
          <p className="text-xs text-slate-400 mb-4">
            Scoring: Technique (40) · Indicator (35) · Response (25)
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                1. Identify MITRE ATT&amp;CK Technique
              </label>
              <select
                value={selectedTech}
                onChange={(e) => setSelectedTech(e.target.value)}
                disabled={!!feedback}
                required
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="">-- Select ATT&amp;CK Technique --</option>
                {techniques.map((t) => (
                  <option key={t.technique_id} value={t.technique_id}>
                    {t.technique_id} — {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                2. Identify Detection Indicator
              </label>
              <select
                value={selectedIndicator}
                onChange={(e) => setSelectedIndicator(e.target.value)}
                disabled={!!feedback}
                required
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="">-- Select Detection Indicator --</option>
                {eventData.indicator_options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                3. Select Defensive Response
              </label>
              <select
                value={selectedResponse}
                onChange={(e) => setSelectedResponse(e.target.value)}
                disabled={!!feedback}
                required
                className="w-full px-3 py-2.5 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="">-- Select Defensive Response --</option>
                {eventData.response_options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {error && <div className="text-xs text-red-400">{error}</div>}

            {!feedback && (
              <button
                type="submit"
                disabled={submitting || !selectedTech || !selectedIndicator || !selectedResponse}
                className="w-full py-2.5 px-4 rounded-lg bg-[#2563EB] hover:bg-blue-600 disabled:opacity-50 text-white text-sm font-medium transition-colors"
              >
                {submitting ? 'Validating Decision...' : 'Submit Decision'}
              </button>
            )}
          </form>
        </div>
      </div>

      {/* Feedback Panel */}
      {feedback && (
        <div
          className={`rounded-xl border p-6 space-y-4 ${
            feedback.detection_success
              ? 'bg-emerald-500/5 border-emerald-500/30'
              : 'bg-amber-500/5 border-amber-500/30'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {feedback.detection_success ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-400" />
              ) : (
                <XCircle className="h-6 w-6 text-amber-400" />
              )}
              <div>
                <h3 className="text-base font-semibold text-white">
                  {feedback.detection_success
                    ? 'Detection Successful!'
                    : 'Detection Partially Missed'}
                </h3>
                <p className="text-xs text-slate-400">
                  Step {feedback.step_number} Score:{' '}
                  <span className="font-mono font-bold text-white">
                    {feedback.score} / {feedback.max_score}
                  </span>
                </p>
              </div>
            </div>

            {feedback.session_completed ? (
              <button
                onClick={() => navigate(`/reports/${eventData.session_id}`)}
                className="px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium inline-flex items-center gap-2"
              >
                <FileBarChart2 className="h-4 w-4" />
                View Control Effectiveness Report
              </button>
            ) : (
              <button
                onClick={() => loadCurrent(eventData.session_id)}
                className="px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-blue-600 text-white text-sm font-medium inline-flex items-center gap-2"
              >
                Next Event (Step {feedback.next_step_unlocked})
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[#0B1120] border border-slate-800">
              <div className="text-slate-400 mb-1">ATT&amp;CK Technique</div>
              <div className={feedback.technique_correct ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'}>
                {feedback.technique_correct ? 'Correct' : 'Incorrect'} — {feedback.expected_technique_id}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#0B1120] border border-slate-800">
              <div className="text-slate-400 mb-1">Detection Indicator</div>
              <div className={feedback.indicator_correct ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'}>
                {feedback.indicator_correct ? 'Recognized' : 'Missed'}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#0B1120] border border-slate-800">
              <div className="text-slate-400 mb-1">Defensive Response</div>
              <div className={feedback.response_correct ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                {feedback.response_correct ? 'Appropriate' : 'Suboptimal'}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[#0B1120] border border-slate-800 space-y-2 text-xs">
            <div className="flex items-center gap-2 text-cyan-400 font-semibold">
              <ShieldCheck className="h-4 w-4" />
              Sigma Reference: {feedback.sigma_rule_reference}{' '}
              <span className="text-[10px] font-normal text-amber-300">
                ({feedback.sigma_is_official ? 'Official Sigma Rule' : 'Illustrative Training Detection Logic'})
              </span>
            </div>
            <p className="text-slate-300 leading-relaxed">{feedback.explanation}</p>
            <p className="text-slate-400">
              <strong className="text-slate-200">Recommendation:</strong> {feedback.learning_recommendation}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
