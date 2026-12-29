import type {
  ComparisonResult,
  ControlReport,
  CurrentEventResponse,
  DashboardStats,
  DecisionFeedback,
  MitreTechnique,
  PlaybookSummary,
  SessionListItem,
  SigmaRule,
} from '../types';

const API_BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.detail) msg = err.detail;
    } catch {
      // ignore parse error
    }
    throw new Error(msg);
  }
  return res.json();
}

export const api = {
  health: () => request<Record<string, unknown>>('/health'),
  getDashboardStats: () => request<DashboardStats>('/dashboard/stats'),
  getPlaybooks: () => request<PlaybookSummary[]>('/playbooks'),
  getPlaybook: (id: string) => request<PlaybookSummary>(`/playbooks/${id}`),
  startSession: (playbook_id: string, learner_id = 'analyst.soc') =>
    request<{
      session_id: string;
      playbook_id: string;
      status: string;
      current_step: number;
      total_steps: number;
      current_event: CurrentEventResponse;
    }>('/sessions', {
      method: 'POST',
      body: JSON.stringify({ playbook_id, learner_id }),
    }),
  getSessions: (params?: { playbook_id?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.playbook_id) qs.set('playbook_id', params.playbook_id);
    if (params?.status) qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<SessionListItem[]>(`/sessions${suffix}`);
  },
  getCurrentEvent: (sessionId: string) =>
    request<CurrentEventResponse>(`/sessions/${sessionId}/current-event`),
  submitDecision: (
    sessionId: string,
    payload: {
      step_number: number;
      technique_id: string;
      detection_indicator: string;
      defensive_response: string;
    },
  ) =>
    request<DecisionFeedback>(`/sessions/${sessionId}/submit`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  completeSession: (sessionId: string) =>
    request<{ session_id: string; status: string }>(`/sessions/${sessionId}/complete`, {
      method: 'POST',
    }),
  getReport: (sessionId: string) => request<ControlReport>(`/sessions/${sessionId}/report`),
  exportReportUrl: (sessionId: string) => `${API_BASE}/sessions/${sessionId}/export`,
  getMitreTechniques: (search?: string, tactic?: string) => {
    const qs = new URLSearchParams();
    if (search) qs.set('search', search);
    if (tactic) qs.set('tactic', tactic);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<MitreTechnique[]>(`/mitre/techniques${suffix}`);
  },
  getSigmaRules: (technique_id?: string) => {
    const suffix = technique_id ? `?technique_id=${encodeURIComponent(technique_id)}` : '';
    return request<SigmaRule[]>(`/sigma/rules${suffix}`);
  },
  compareSessions: (run_a_session_id: string, run_b_session_id: string) =>
    request<ComparisonResult>('/comparison', {
      method: 'POST',
      body: JSON.stringify({ run_a_session_id, run_b_session_id }),
    }),
  resetDemoData: () => request<{ status: string; message: string }>('/demo/reset', { method: 'POST' }),
};
