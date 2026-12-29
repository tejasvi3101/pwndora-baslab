import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.entities import (
    LearnerDecision,
    SimulationResult,
    SimulationSession,
    SimulationStep,
)
from app.schemas.schemas import (
    CurrentEventResponse,
    DecisionFeedback,
    SubmitDecisionRequest,
)
from app.services.detection_validator import validate_decision
from app.services.playbook_service import playbook_service
from app.services.report_generator import generate_control_effectiveness_report
from app.services.sigma_service import sigma_service


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def create_session(db: Session, playbook_id: str, learner_id: str, is_demo: bool = False) -> SimulationSession:
    pb = playbook_service.get_internal(playbook_id)
    if not pb:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Playbook '{playbook_id}' not found.",
        )

    session_id = f"SIM-{uuid.uuid4().hex[:8].upper()}"
    session = SimulationSession(
        id=session_id,
        playbook_id=pb.id,
        learner_id=learner_id,
        status="IN_PROGRESS",
        current_step=1,
        total_steps=pb.total_steps,
        is_demo=is_demo,
        started_at=utcnow(),
    )
    db.add(session)

    for tech in pb.techniques:
        step = SimulationStep(
            session_id=session_id,
            step_number=tech.step_number,
            technique_id=tech.technique_id,
            status="ACTIVE" if tech.step_number == 1 else "LOCKED",
            unlocked_at=utcnow() if tech.step_number == 1 else None,
        )
        db.add(step)

    db.commit()
    db.refresh(session)
    return session


def get_current_event(db: Session, session_id: str) -> CurrentEventResponse:
    session = db.query(SimulationSession).filter(SimulationSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Simulation session not found.")

    if session.status == "COMPLETED":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Simulation session is already completed. View the report instead.",
        )

    pb = playbook_service.get_internal(session.playbook_id)
    if not pb:
        raise HTTPException(status_code=500, detail="Playbook definition missing.")

    step_data = next(
        (t for t in pb.techniques if t.step_number == session.current_step),
        None,
    )
    if not step_data:
        raise HTTPException(status_code=500, detail="Current step data not found.")

    return CurrentEventResponse(
        session_id=session.id,
        playbook_id=pb.id,
        playbook_name=pb.name,
        status=session.status,
        current_step=session.current_step,
        total_steps=session.total_steps,
        step_number=step_data.step_number,
        tactic_hint=step_data.tactic,
        scenario_description=step_data.scenario_description,
        event_source=step_data.event_source,
        difficulty=step_data.difficulty,
        synthetic_log_evidence=step_data.synthetic_log_evidence,
        indicator_options=step_data.indicator_options,
        response_options=step_data.response_options,
    )


def submit_decision(
    db: Session,
    session_id: str,
    payload: SubmitDecisionRequest,
) -> DecisionFeedback:
    session = db.query(SimulationSession).filter(SimulationSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Simulation session not found.")

    if session.status == "COMPLETED":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot submit answers after simulation completion.",
        )

    if payload.step_number != session.current_step:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid step order. Expected step {session.current_step}, got {payload.step_number}.",
        )

    existing_decision = (
        db.query(LearnerDecision)
        .filter(
            LearnerDecision.session_id == session_id,
            LearnerDecision.step_number == payload.step_number,
        )
        .first()
    )
    if existing_decision:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Step {payload.step_number} has already been submitted.",
        )

    pb = playbook_service.get_internal(session.playbook_id)
    if not pb:
        raise HTTPException(status_code=500, detail="Playbook definition missing.")

    expected = next(
        (t for t in pb.techniques if t.step_number == payload.step_number),
        None,
    )
    if not expected:
        raise HTTPException(status_code=404, detail="Playbook step not found.")

    outcome = validate_decision(
        expected=expected,
        submitted_technique_id=payload.technique_id,
        submitted_indicator=payload.detection_indicator,
        submitted_response=payload.defensive_response,
    )

    sigma_rule = sigma_service.get_rule(expected.sigma_rule_reference)
    sigma_is_official = bool(sigma_rule.is_official) if sigma_rule else False

    decision = LearnerDecision(
        session_id=session_id,
        step_number=payload.step_number,
        expected_technique_id=expected.technique_id,
        expected_technique_name=expected.technique_name,
        tactic=expected.tactic,
        submitted_technique_id=payload.technique_id.strip().upper(),
        submitted_indicator=payload.detection_indicator.strip(),
        submitted_response=payload.defensive_response.strip(),
        expected_indicator=expected.detection_indicator,
        expected_response=expected.expected_response,
        technique_correct=outcome.technique_correct,
        indicator_correct=outcome.indicator_correct,
        response_correct=outcome.response_correct,
        detection_success=outcome.detection_success,
        score=outcome.score,
        max_score=outcome.max_score,
        missed_indicator=outcome.missed_indicator,
        sigma_reference=expected.sigma_rule_reference,
        explanation=expected.explanation,
    )
    db.add(decision)

    # Update current step record
    curr_step_rec = (
        db.query(SimulationStep)
        .filter(
            SimulationStep.session_id == session_id,
            SimulationStep.step_number == payload.step_number,
        )
        .first()
    )
    if curr_step_rec:
        curr_step_rec.status = "COMPLETED"
        curr_step_rec.completed_at = utcnow()

    next_step_unlocked: Optional[int] = None
    session_completed = False

    if session.current_step < session.total_steps:
        next_step_unlocked = session.current_step + 1
        session.current_step = next_step_unlocked
        next_step_rec = (
            db.query(SimulationStep)
            .filter(
                SimulationStep.session_id == session_id,
                SimulationStep.step_number == next_step_unlocked,
            )
            .first()
        )
        if next_step_rec:
            next_step_rec.status = "ACTIVE"
            next_step_rec.unlocked_at = utcnow()
        db.commit()
    else:
        session.status = "COMPLETED"
        session.completed_at = utcnow()
        session_completed = True
        db.commit()
        _finalize_session_results_and_report(db, session)

    return DecisionFeedback(
        step_number=payload.step_number,
        technique_correct=outcome.technique_correct,
        indicator_correct=outcome.indicator_correct,
        response_correct=outcome.response_correct,
        detection_success=outcome.detection_success,
        score=outcome.score,
        max_score=outcome.max_score,
        expected_technique_id=expected.technique_id,
        expected_technique_name=expected.technique_name,
        expected_indicator=expected.detection_indicator,
        expected_response=expected.expected_response,
        submitted_technique_id=payload.technique_id.strip().upper(),
        submitted_indicator=payload.detection_indicator.strip(),
        submitted_response=payload.defensive_response.strip(),
        sigma_rule_reference=expected.sigma_rule_reference,
        sigma_is_official=sigma_is_official,
        explanation=expected.explanation,
        learning_recommendation=expected.recommendation,
        next_step_unlocked=next_step_unlocked,
        session_completed=session_completed,
    )


def complete_session(db: Session, session_id: str) -> SimulationSession:
    session = db.query(SimulationSession).filter(SimulationSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Simulation session not found.")

    if session.status == "COMPLETED":
        return session

    session.status = "COMPLETED"
    session.completed_at = utcnow()
    db.commit()
    _finalize_session_results_and_report(db, session)
    db.refresh(session)
    return session


def _finalize_session_results_and_report(db: Session, session: SimulationSession) -> None:
    decisions = (
        db.query(LearnerDecision)
        .filter(LearnerDecision.session_id == session.id)
        .order_by(LearnerDecision.step_number.asc())
        .all()
    )
    total_events = len(decisions) if decisions else session.total_steps
    detected_events = sum(1 for d in decisions if d.detection_success)
    undetected_events = max(total_events - detected_events, 0)
    tech_correct = sum(1 for d in decisions if d.technique_correct)
    ind_correct = sum(1 for d in decisions if d.indicator_correct)
    resp_correct = sum(1 for d in decisions if d.response_correct)

    total_score = sum(d.score for d in decisions)
    max_score = total_events * 100
    avg_score = round(total_score / total_events, 1) if total_events else 0.0
    detection_rate = round((detected_events / total_events) * 100, 1) if total_events else 0.0
    technique_accuracy = round((tech_correct / total_events) * 100, 1) if total_events else 0.0
    indicator_accuracy = round((ind_correct / total_events) * 100, 1) if total_events else 0.0
    response_accuracy = round((resp_correct / total_events) * 100, 1) if total_events else 0.0
    missed_indicators_count = sum(1 for d in decisions if d.missed_indicator)

    pb = playbook_service.get_internal(session.playbook_id)
    gap_categories = set()
    for d in decisions:
        if not d.detection_success or not d.response_correct:
            if pb:
                tech = next((t for t in pb.techniques if t.step_number == d.step_number), None)
                gap_categories.add(tech.control_gap_category if tech else "Monitoring recognition gap")
            else:
                gap_categories.add("Monitoring recognition gap")

    existing_result = (
        db.query(SimulationResult)
        .filter(SimulationResult.session_id == session.id)
        .first()
    )
    if existing_result:
        existing_result.total_events = total_events
        existing_result.detected_events = detected_events
        existing_result.undetected_events = undetected_events
        existing_result.detection_rate = detection_rate
        existing_result.technique_accuracy = technique_accuracy
        existing_result.indicator_accuracy = indicator_accuracy
        existing_result.response_accuracy = response_accuracy
        existing_result.total_score = total_score
        existing_result.max_score = max_score
        existing_result.average_score = avg_score
        existing_result.missed_indicators_count = missed_indicators_count
        existing_result.control_gaps_count = len(gap_categories)
    else:
        db.add(
            SimulationResult(
                session_id=session.id,
                total_events=total_events,
                detected_events=detected_events,
                undetected_events=undetected_events,
                detection_rate=detection_rate,
                technique_accuracy=technique_accuracy,
                indicator_accuracy=indicator_accuracy,
                response_accuracy=response_accuracy,
                total_score=total_score,
                max_score=max_score,
                average_score=avg_score,
                missed_indicators_count=missed_indicators_count,
                control_gaps_count=len(gap_categories),
            )
        )
    db.commit()

    generate_control_effectiveness_report(db, session)
