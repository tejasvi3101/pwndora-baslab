from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.database.db import Base


def utcnow():
    return datetime.now(timezone.utc)


class PlaybookRecord(Base):
    __tablename__ = "playbooks"

    id = Column(String(32), primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    category = Column(String(120), nullable=False)
    description = Column(Text, nullable=False)
    difficulty = Column(String(32), nullable=False)
    estimated_duration = Column(String(64), nullable=False)
    total_steps = Column(Integer, nullable=False)
    version = Column(String(32), nullable=False, default="1.0.0")
    objectives = Column(JSON, nullable=False, default=list)
    tactics = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    sessions = relationship("SimulationSession", back_populates="playbook")


class SimulationSession(Base):
    __tablename__ = "simulation_sessions"

    id = Column(String(64), primary_key=True, index=True)
    playbook_id = Column(String(32), ForeignKey("playbooks.id"), nullable=False, index=True)
    learner_id = Column(String(120), nullable=False, default="analyst.demo")
    status = Column(String(32), nullable=False, default="IN_PROGRESS")  # IN_PROGRESS, COMPLETED, ABORTED
    current_step = Column(Integer, nullable=False, default=1)
    total_steps = Column(Integer, nullable=False)
    is_demo = Column(Boolean, nullable=False, default=False)
    started_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    playbook = relationship("PlaybookRecord", back_populates="sessions")
    steps = relationship("SimulationStep", back_populates="session", cascade="all, delete-orphan")
    decisions = relationship("LearnerDecision", back_populates="session", cascade="all, delete-orphan")
    result = relationship("SimulationResult", back_populates="session", uselist=False, cascade="all, delete-orphan")
    report = relationship("GeneratedReport", back_populates="session", uselist=False, cascade="all, delete-orphan")


class SimulationStep(Base):
    __tablename__ = "simulation_steps"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(String(64), ForeignKey("simulation_sessions.id"), nullable=False, index=True)
    step_number = Column(Integer, nullable=False)
    technique_id = Column(String(32), nullable=False)
    status = Column(String(32), nullable=False, default="LOCKED")  # LOCKED, ACTIVE, COMPLETED
    unlocked_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    session = relationship("SimulationSession", back_populates="steps")


class LearnerDecision(Base):
    __tablename__ = "learner_decisions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(String(64), ForeignKey("simulation_sessions.id"), nullable=False, index=True)
    step_number = Column(Integer, nullable=False)
    expected_technique_id = Column(String(32), nullable=False)
    expected_technique_name = Column(String(200), nullable=False)
    tactic = Column(String(120), nullable=False)

    submitted_technique_id = Column(String(32), nullable=False)
    submitted_indicator = Column(String(255), nullable=False)
    submitted_response = Column(String(255), nullable=False)

    expected_indicator = Column(String(255), nullable=False)
    expected_response = Column(String(255), nullable=False)

    technique_correct = Column(Boolean, nullable=False, default=False)
    indicator_correct = Column(Boolean, nullable=False, default=False)
    response_correct = Column(Boolean, nullable=False, default=False)
    detection_success = Column(Boolean, nullable=False, default=False)

    score = Column(Integer, nullable=False, default=0)
    max_score = Column(Integer, nullable=False, default=100)
    missed_indicator = Column(String(255), nullable=True)
    sigma_reference = Column(String(255), nullable=True)
    explanation = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    session = relationship("SimulationSession", back_populates="decisions")


class SimulationResult(Base):
    __tablename__ = "simulation_results"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(String(64), ForeignKey("simulation_sessions.id"), unique=True, nullable=False, index=True)
    total_events = Column(Integer, nullable=False)
    detected_events = Column(Integer, nullable=False)
    undetected_events = Column(Integer, nullable=False)
    detection_rate = Column(Float, nullable=False)
    technique_accuracy = Column(Float, nullable=False)
    indicator_accuracy = Column(Float, nullable=False)
    response_accuracy = Column(Float, nullable=False)
    total_score = Column(Integer, nullable=False)
    max_score = Column(Integer, nullable=False)
    average_score = Column(Float, nullable=False)
    missed_indicators_count = Column(Integer, nullable=False)
    control_gaps_count = Column(Integer, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    session = relationship("SimulationSession", back_populates="result")


class GeneratedReport(Base):
    __tablename__ = "generated_reports"

    id = Column(String(64), primary_key=True, index=True)
    session_id = Column(String(64), ForeignKey("simulation_sessions.id"), unique=True, nullable=False, index=True)
    playbook_id = Column(String(32), nullable=False, index=True)
    report_version = Column(String(32), nullable=False, default="1.0.0")
    schema_version = Column(String(32), nullable=False, default="1.0.0")
    report_payload = Column(JSON, nullable=False)
    generated_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    session = relationship("SimulationSession", back_populates="report")


class SessionComparison(Base):
    __tablename__ = "session_comparisons"

    id = Column(String(64), primary_key=True, index=True)
    run_a_session_id = Column(String(64), ForeignKey("simulation_sessions.id"), nullable=False)
    run_b_session_id = Column(String(64), ForeignKey("simulation_sessions.id"), nullable=False)
    playbook_id = Column(String(32), nullable=False)
    detection_improvement = Column(Float, nullable=False)
    comparison_payload = Column(JSON, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
