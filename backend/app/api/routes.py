import json
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.core.config import APP_NAME, APP_VERSION, SCHEMA_VERSION
from app.database.db import get_db
from app.models.entities import (
    GeneratedReport,
    LearnerDecision,
    PlaybookRecord,
    SessionComparison,
    SimulationResult,
    SimulationSession,
)
from app.schemas.schemas import (
    CreateComparisonRequest,
    CreateSessionRequest,
    CurrentEventResponse,
    DecisionFeedback,
    MitreTechnique,
    PlaybookSummary,
    SessionListItem,
    SigmaRule,
    SubmitDecisionRequest,
)
from app.services.attack_service import attack_service
from app.services.playbook_service import playbook_service
from app.services.report_generator import (
    compare_sessions,
    generate_control_effectiveness_report,
)
from app.services.seed_service import reset_demo_data
from app.services.sigma_service import sigma_service
from app.services.simulation_engine import (
    complete_session,
    create_session,
    get_current_event,
    submit_decision,
)

router = APIRouter(prefix="/api")


# --- Health ---
@router.get("/health")
def health_check():
    return {
        "status": "healthy",
        "app": APP_NAME,
        "version": APP_VERSION,
        "schema_version": SCHEMA_VERSION,
        "playbooks_loaded": len(playbook_service.list_summaries()),
        "mitre_techniques_loaded": attack_service.total_count(),
        "mitre_source": attack_service.source_mode,
        "sigma_rules_loaded": len(sigma_service.list_rules()),
    }


# --- Dashboard Stats ---
@router.get("/dashboard/stats")
def dashboard_stats(db: Session = Depends(get_db)):
    total_playbooks = db.query(PlaybookRecord).count()
    sessions = db.query(SimulationSession).all()
    results = db.query(SimulationResult).all()
    decisions = db.query(LearnerDecision).all()

    total_sessions = len(sessions)
    completed_sessions = sum(1 for s in sessions if s.status == "COMPLETED")

    if results:
        avg_detection_rate = round(sum(r.detection_rate for r in results) / len(results), 1)
        avg_response_rate = round(sum(r.response_accuracy for r in results) / len(results), 1)
        avg_score = round(sum(r.average_score for r in results) / len(results), 1)
        total_missed_indicators = sum(r.missed_indicators_count for r in results)
        total_control_gaps = sum(r.control_gaps_count for r in results)
    else:
        avg_detection_rate = 0.0
        avg_response_rate = 0.0
        avg_score = 0.0
        total_missed_indicators = 0
        total_control_gaps = 0

    # Detection performance trend across completed sessions
    result_map = {r.session_id: r for r in results}
    completed_list = sorted(
        [s for s in sessions if s.status == "COMPLETED" and s.id in result_map],
        key=lambda x: x.started_at,
    )
    detection_trend = [
        {
            "session_id": s.id,
            "playbook_id": s.playbook_id,
            "detection_rate": result_map[s.id].detection_rate,
            "response_accuracy": result_map[s.id].response_accuracy,
            "average_score": result_map[s.id].average_score,
            "detected": result_map[s.id].detected_events,
            "undetected": result_map[s.id].undetected_events,
        }
        for s in completed_list
    ]

    # Technique detection breakdown
    tech_stats = {}
    for d in decisions:
        entry = tech_stats.setdefault(
            d.expected_technique_id,
            {
                "technique_id": d.expected_technique_id,
                "technique_name": d.expected_technique_name,
                "tactic": d.tactic,
                "attempts": 0,
                "detected": 0,
            },
        )
        entry["attempts"] += 1
        if d.detection_success:
            entry["detected"] += 1
    technique_performance = [
        {
            **v,
            "detection_rate": round((v["detected"] / v["attempts"]) * 100, 1) if v["attempts"] else 0.0,
        }
        for v in tech_stats.values()
    ]

    # Playbook performance
    pb_records = {p.id: p.name for p in db.query(PlaybookRecord).all()}
    pb_stats = {}
    for s in completed_list:
        r = result_map[s.id]
        entry = pb_stats.setdefault(
            s.playbook_id,
            {
                "playbook_id": s.playbook_id,
                "playbook_name": pb_records.get(s.playbook_id, s.playbook_id),
                "executions": 0,
                "scores": [],
                "detection_rates": [],
            },
        )
        entry["executions"] += 1
        entry["scores"].append(r.average_score)
        entry["detection_rates"].append(r.detection_rate)

    playbook_performance = [
        {
            "playbook_id": v["playbook_id"],
            "playbook_name": v["playbook_name"],
            "executions": v["executions"],
            "average_score": round(sum(v["scores"]) / len(v["scores"]), 1),
            "average_detection_rate": round(sum(v["detection_rates"]) / len(v["detection_rates"]), 1),
        }
        for v in pb_stats.values()
    ]

    # Recent activity
    recent_sessions = sorted(sessions, key=lambda x: x.started_at, reverse=True)[:8]
    recent_activity = [
        {
            "session_id": s.id,
            "playbook_id": s.playbook_id,
            "playbook_name": pb_records.get(s.playbook_id, s.playbook_id),
            "learner_id": s.learner_id,
            "status": s.status,
            "is_demo": s.is_demo,
            "detection_rate": result_map[s.id].detection_rate if s.id in result_map else None,
            "average_score": result_map[s.id].average_score if s.id in result_map else None,
            "started_at": s.started_at.isoformat(),
        }
        for s in recent_sessions
    ]

    return {
        "cards": {
            "total_playbooks": total_playbooks,
            "total_sessions": total_sessions,
            "completed_sessions": completed_sessions,
            "average_detection_rate": avg_detection_rate,
            "correct_response_rate": avg_response_rate,
            "missed_indicators": total_missed_indicators,
            "identified_control_gaps": total_control_gaps,
            "average_simulation_score": avg_score,
        },
        "detection_trend": detection_trend,
        "technique_performance": technique_performance,
        "playbook_performance": playbook_performance,
        "recent_activity": recent_activity,
        "gap_overview": {
            "undetected_events": sum(r.undetected_events for r in results),
            "missed_indicators": total_missed_indicators,
            "response_weaknesses": sum(1 for d in decisions if not d.response_correct),
        },
    }


# --- Playbooks ---
@router.get("/playbooks", response_model=List[PlaybookSummary])
def list_playbooks():
    return playbook_service.list_summaries()


@router.get("/playbooks/{playbook_id}", response_model=PlaybookSummary)
def get_playbook(playbook_id: str):
    pb = playbook_service.get_summary(playbook_id)
    if not pb:
        raise HTTPException(status_code=404, detail="Playbook not found.")
    return pb


# --- Simulation Sessions ---
@router.post("/sessions")
def start_simulation(payload: CreateSessionRequest, db: Session = Depends(get_db)):
    session = create_session(db, playbook_id=payload.playbook_id, learner_id=payload.learner_id)
    current = get_current_event(db, session.id)
    return {
        "session_id": session.id,
        "playbook_id": session.playbook_id,
        "learner_id": session.learner_id,
        "status": session.status,
        "current_step": session.current_step,
        "total_steps": session.total_steps,
        "current_event": current,
    }


@router.get("/sessions", response_model=List[SessionListItem])
def list_sessions(
    playbook_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    query = db.query(SimulationSession)
    if playbook_id:
        query = query.filter(SimulationSession.playbook_id == playbook_id)
    if status:
        query = query.filter(SimulationSession.status == status)
    sessions = query.order_by(SimulationSession.started_at.desc()).all()

    pb_map = {p.id: p.name for p in db.query(PlaybookRecord).all()}
    res_map = {r.session_id: r for r in db.query(SimulationResult).all()}

    items = []
    for s in sessions:
        r = res_map.get(s.id)
        items.append(
            SessionListItem(
                session_id=s.id,
                playbook_id=s.playbook_id,
                playbook_name=pb_map.get(s.playbook_id, s.playbook_id),
                learner_id=s.learner_id,
                status=s.status,
                current_step=s.current_step,
                total_steps=s.total_steps,
                detection_rate=r.detection_rate if r else None,
                average_score=r.average_score if r else None,
                is_demo=s.is_demo,
                started_at=s.started_at,
                completed_at=s.completed_at,
            )
        )
    return items


@router.get("/sessions/{session_id}")
def get_session_details(session_id: str, db: Session = Depends(get_db)):
    session = db.query(SimulationSession).filter(SimulationSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Simulation session not found.")
    pb = playbook_service.get_summary(session.playbook_id)
    decisions = (
        db.query(LearnerDecision)
        .filter(LearnerDecision.session_id == session_id)
        .order_by(LearnerDecision.step_number.asc())
        .all()
    )
    return {
        "session_id": session.id,
        "playbook_id": session.playbook_id,
        "playbook_name": pb.name if pb else session.playbook_id,
        "learner_id": session.learner_id,
        "status": session.status,
        "current_step": session.current_step,
        "total_steps": session.total_steps,
        "is_demo": session.is_demo,
        "started_at": session.started_at.isoformat(),
        "completed_at": session.completed_at.isoformat() if session.completed_at else None,
        "completed_decisions": [
            {
                "step_number": d.step_number,
                "technique_id": d.expected_technique_id,
                "technique_name": d.expected_technique_name,
                "tactic": d.tactic,
                "detection_success": d.detection_success,
                "score": d.score,
                "max_score": d.max_score,
                "sigma_reference": d.sigma_reference,
            }
            for d in decisions
        ],
    }


@router.get("/sessions/{session_id}/current-event", response_model=CurrentEventResponse)
def get_session_current_event(session_id: str, db: Session = Depends(get_db)):
    return get_current_event(db, session_id)


@router.post("/sessions/{session_id}/submit", response_model=DecisionFeedback)
def submit_session_decision(
    session_id: str,
    payload: SubmitDecisionRequest,
    db: Session = Depends(get_db),
):
    return submit_decision(db, session_id, payload)


@router.post("/sessions/{session_id}/complete")
def complete_simulation_session(session_id: str, db: Session = Depends(get_db)):
    session = complete_session(db, session_id)
    return {
        "session_id": session.id,
        "status": session.status,
        "completed_at": session.completed_at.isoformat() if session.completed_at else None,
    }


# --- Reports & Export ---
@router.get("/sessions/{session_id}/report")
def get_session_report(session_id: str, db: Session = Depends(get_db)):
    session = db.query(SimulationSession).filter(SimulationSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Simulation session not found.")
    if session.status != "COMPLETED":
        raise HTTPException(status_code=400, detail="Report is only available for COMPLETED sessions.")
    report = (
        db.query(GeneratedReport)
        .filter(GeneratedReport.session_id == session_id)
        .first()
    )
    if not report:
        report = generate_control_effectiveness_report(db, session)
    return report.report_payload


@router.get("/sessions/{session_id}/export")
def export_session_report_json(session_id: str, db: Session = Depends(get_db)):
    payload = get_session_report(session_id, db)
    filename = f"PWNDORA_BASLab_Report_{session_id}.json"
    return JSONResponse(
        content=payload,
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "X-RiskView360-Schema-Version": SCHEMA_VERSION,
        },
    )


# --- MITRE ATT&CK ---
@router.get("/mitre/techniques", response_model=List[MitreTechnique])
def list_mitre_techniques(
    search: Optional[str] = Query(None),
    tactic: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=500),
):
    return attack_service.list_techniques(search=search, tactic=tactic, limit=limit)


@router.get("/mitre/techniques/{technique_id}", response_model=MitreTechnique)
def get_mitre_technique(technique_id: str):
    tech = attack_service.get_technique(technique_id)
    if not tech:
        raise HTTPException(status_code=404, detail="MITRE ATT&CK technique not found.")
    return tech


# --- Sigma Rules ---
@router.get("/sigma/rules", response_model=List[SigmaRule])
def list_sigma_rules(technique_id: Optional[str] = Query(None)):
    return sigma_service.list_rules(technique_id=technique_id)


@router.get("/sigma/rules/{rule_id}", response_model=SigmaRule)
def get_sigma_rule(rule_id: str):
    rule = sigma_service.get_rule(rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="Sigma rule reference not found.")
    return rule


# --- Playbook Comparison ---
@router.post("/comparison")
def create_comparison(payload: CreateComparisonRequest, db: Session = Depends(get_db)):
    comp = compare_sessions(db, payload.run_a_session_id, payload.run_b_session_id)
    return {
        "comparison_id": comp.id,
        **comp.comparison_payload,
    }


@router.get("/comparison/{comparison_id}")
def get_comparison(comparison_id: str, db: Session = Depends(get_db)):
    comp = db.query(SessionComparison).filter(SessionComparison.id == comparison_id).first()
    if not comp:
        raise HTTPException(status_code=404, detail="Comparison not found.")
    return {
        "comparison_id": comp.id,
        **comp.comparison_payload,
    }


# --- Demo Data Reset ---
@router.post("/demo/reset")
def reset_demo(db: Session = Depends(get_db)):
    reset_demo_data(db)
    return {"status": "ok", "message": "Demo simulation sessions have been safely reset."}
