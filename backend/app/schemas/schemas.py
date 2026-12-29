from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


# --- Playbook JSON Schema Models ---

class SyntheticLogEvent(BaseModel):
    event_id: int
    source: str
    channel: str
    severity: str
    timestamp: str
    hostname: str
    username: str
    summary: str
    fields: Dict[str, Any]


class PlaybookTechniqueSchema(BaseModel):
    step_number: int = Field(..., ge=1)
    technique_id: str = Field(..., pattern=r"^T\d{4}(\.\d{3})?$")
    technique_name: str
    tactic: str
    scenario_description: str
    synthetic_log_evidence: List[SyntheticLogEvent]
    event_source: str
    detection_indicator: str
    indicator_options: List[str]
    sigma_rule_reference: str
    expected_response: str
    response_options: List[str]
    explanation: str
    difficulty: str = "High"
    control_gap_category: str = "Endpoint monitoring recognition gap"
    recommendation: str = "Improve event correlation and analyst investigation procedures."


class PlaybookSchema(BaseModel):
    id: str
    name: str
    category: str
    description: str
    difficulty: str
    objectives: List[str]
    estimated_duration: str
    techniques: List[PlaybookTechniqueSchema] = Field(..., min_length=4, max_length=6)
    total_steps: int
    version: str = "1.0.0"


# --- Public (answer-stripped) Playbook Responses ---

class PlaybookSummary(BaseModel):
    id: str
    name: str
    category: str
    description: str
    difficulty: str
    objectives: List[str]
    estimated_duration: str
    total_steps: int
    tactics: List[str]
    version: str


# --- Simulation Session Schemas ---

class CreateSessionRequest(BaseModel):
    playbook_id: str
    learner_id: str = Field(default="analyst.soc", min_length=2, max_length=120)


class SubmitDecisionRequest(BaseModel):
    step_number: int = Field(..., ge=1)
    technique_id: str = Field(..., min_length=2, max_length=32)
    detection_indicator: str = Field(..., min_length=2, max_length=255)
    defensive_response: str = Field(..., min_length=2, max_length=255)


class DecisionFeedback(BaseModel):
    step_number: int
    technique_correct: bool
    indicator_correct: bool
    response_correct: bool
    detection_success: bool
    score: int
    max_score: int
    expected_technique_id: str
    expected_technique_name: str
    expected_indicator: str
    expected_response: str
    submitted_technique_id: str
    submitted_indicator: str
    submitted_response: str
    sigma_rule_reference: str
    sigma_is_official: bool
    explanation: str
    learning_recommendation: str
    next_step_unlocked: Optional[int]
    session_completed: bool


class CurrentEventResponse(BaseModel):
    session_id: str
    playbook_id: str
    playbook_name: str
    status: str
    current_step: int
    total_steps: int
    step_number: int
    tactic_hint: str
    scenario_description: str
    event_source: str
    difficulty: str
    synthetic_log_evidence: List[SyntheticLogEvent]
    indicator_options: List[str]
    response_options: List[str]
    synthetic_notice: str = "SYNTHETIC TRAINING TELEMETRY – NOT LIVE SYSTEM DATA."


# --- MITRE & Sigma Schemas ---

class MitreTechnique(BaseModel):
    technique_id: str
    name: str
    tactics: List[str]
    description: str
    data_sources: List[str]
    detection_info: str
    url: str
    deprecated: bool = False
    revoked: bool = False


class SigmaRule(BaseModel):
    id: str
    title: str
    rule_identifier: Optional[str] = None
    is_official: bool
    label: str
    related_technique_id: str
    log_source: str
    detection_purpose: str
    relevant_fields: List[str]
    explanation: str
    reference_url: str


# --- Comparison Schemas ---

class CreateComparisonRequest(BaseModel):
    run_a_session_id: str
    run_b_session_id: str


class SessionListItem(BaseModel):
    session_id: str
    playbook_id: str
    playbook_name: str
    learner_id: str
    status: str
    current_step: int
    total_steps: int
    detection_rate: Optional[float] = None
    average_score: Optional[float] = None
    is_demo: bool = False
    started_at: datetime
    completed_at: Optional[datetime] = None
