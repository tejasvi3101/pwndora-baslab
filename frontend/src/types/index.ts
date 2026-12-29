export interface PlaybookSummary {
  id: string;
  name: string;
  category: string;
  description: string;
  difficulty: string;
  objectives: string[];
  estimated_duration: string;
  total_steps: number;
  tactics: string[];
  version: string;
}

export interface SyntheticLogEvent {
  event_id: number;
  source: string;
  channel: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical' | string;
  timestamp: string;
  hostname: string;
  username: string;
  summary: string;
  fields: Record<string, unknown>;
}

export interface CurrentEventResponse {
  session_id: string;
  playbook_id: string;
  playbook_name: string;
  status: string;
  current_step: number;
  total_steps: number;
  step_number: number;
  tactic_hint: string;
  scenario_description: string;
  event_source: string;
  difficulty: string;
  synthetic_log_evidence: SyntheticLogEvent[];
  indicator_options: string[];
  response_options: string[];
  synthetic_notice: string;
}

export interface DecisionFeedback {
  step_number: number;
  technique_correct: boolean;
  indicator_correct: boolean;
  response_correct: boolean;
  detection_success: boolean;
  score: number;
  max_score: number;
  expected_technique_id: string;
  expected_technique_name: string;
  expected_indicator: string;
  expected_response: string;
  submitted_technique_id: string;
  submitted_indicator: string;
  submitted_response: string;
  sigma_rule_reference: string;
  sigma_is_official: boolean;
  explanation: string;
  learning_recommendation: string;
  next_step_unlocked: number | null;
  session_completed: boolean;
}

export interface SessionListItem {
  session_id: string;
  playbook_id: string;
  playbook_name: string;
  learner_id: string;
  status: string;
  current_step: number;
  total_steps: number;
  detection_rate: number | null;
  average_score: number | null;
  is_demo: boolean;
  started_at: string;
  completed_at: string | null;
}

export interface MitreTechnique {
  technique_id: string;
  name: string;
  tactics: string[];
  description: string;
  data_sources: string[];
  detection_info: string;
  url: string;
  deprecated: boolean;
  revoked: boolean;
}

export interface SigmaRule {
  id: string;
  title: string;
  rule_identifier: string | null;
  is_official: boolean;
  label: string;
  related_technique_id: string;
  log_source: string;
  detection_purpose: string;
  relevant_fields: string[];
  explanation: string;
  reference_url: string;
}

export interface ControlReport {
  schema_version: string;
  report_version: string;
  report_title: string;
  report_id: string;
  simulation_id: string;
  playbook_id: string;
  playbook_name: string;
  learner_id: string;
  session_date: string;
  completion_status: string;
  generated_at: string;
  integration_target: string;
  summary: {
    total_events: number;
    correctly_detected_events: number;
    undetected_events: number;
    detection_rate: number;
    technique_accuracy: number;
    indicator_accuracy: number;
    response_accuracy: number;
    total_score: number;
    max_score: number;
    overall_score: number;
  };
  technique_results: Array<{
    step_number: number;
    technique_id: string;
    technique_name: string;
    tactic: string;
    detection_success: boolean;
    technique_correct: boolean;
    indicator_identified: boolean;
    response_correct: boolean;
    score: number;
    max_score: number;
    sigma_reference: string;
  }>;
  missed_indicators: Array<{
    step_number: number;
    technique_id: string;
    technique_name: string;
    expected_indicator: string;
    selected_indicator: string;
    associated_evidence: string;
    suggested_improvement: string;
  }>;
  control_gaps: Array<{
    category: string;
    affected_techniques: string[];
    training_note: string;
  }>;
  recommendations: string[];
}

export interface ComparisonResult {
  comparison_id: string;
  playbook_id: string;
  run_a: { session_id: string; learner_id: string; summary: ControlReport['summary'] };
  run_b: { session_id: string; learner_id: string; summary: ControlReport['summary'] };
  detection_improvement: number;
  score_improvement: number;
  response_improvement: number;
  trend: 'IMPROVED' | 'DECLINED' | 'UNCHANGED';
  technique_comparison: Array<{
    technique_id: string;
    technique_name: string;
    tactic: string;
    run_a_detected: boolean;
    run_b_detected: boolean;
    run_a_score: number;
    run_b_score: number;
    score_delta: number;
  }>;
  note: string;
}

export interface DashboardStats {
  cards: {
    total_playbooks: number;
    total_sessions: number;
    completed_sessions: number;
    average_detection_rate: number;
    correct_response_rate: number;
    missed_indicators: number;
    identified_control_gaps: number;
    average_simulation_score: number;
  };
  detection_trend: Array<{
    session_id: string;
    playbook_id: string;
    detection_rate: number;
    response_accuracy: number;
    average_score: number;
    detected: number;
    undetected: number;
  }>;
  technique_performance: Array<{
    technique_id: string;
    technique_name: string;
    tactic: string;
    attempts: number;
    detected: number;
    detection_rate: number;
  }>;
  playbook_performance: Array<{
    playbook_id: string;
    playbook_name: string;
    executions: number;
    average_score: number;
    average_detection_rate: number;
  }>;
  recent_activity: Array<{
    session_id: string;
    playbook_id: string;
    playbook_name: string;
    learner_id: string;
    status: string;
    is_demo: boolean;
    detection_rate: number | null;
    average_score: number | null;
    started_at: string;
  }>;
  gap_overview: {
    undetected_events: number;
    missed_indicators: number;
    response_weaknesses: number;
  };
}
