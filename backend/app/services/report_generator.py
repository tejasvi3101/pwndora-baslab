import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.core.config import APP_VERSION, SCHEMA_VERSION
from app.models.entities import (
    GeneratedReport,
    LearnerDecision,
    SessionComparison,
    SimulationResult,
    SimulationSession,
)
from app.services.playbook_service import playbook_service


def utcnow_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def generate_control_effectiveness_report(
    db: Session,
    session: SimulationSession,
) -> GeneratedReport:
    existing = (
        db.query(GeneratedReport)
        .filter(GeneratedReport.session_id == session.id)
        .first()
    )
    if existing:
        return existing

    pb = playbook_service.get_internal(session.playbook_id)
    result = (
        db.query(SimulationResult)
        .filter(SimulationResult.session_id == session.id)
        .first()
    )
    decisions = (
        db.query(LearnerDecision)
        .filter(LearnerDecision.session_id == session.id)
        .order_by(LearnerDecision.step_number.asc())
        .all()
    )

    if not result:
        raise HTTPException(status_code=400, detail="Simulation results not finalized yet.")

    technique_results: List[Dict[str, Any]] = []
    missed_indicators: List[Dict[str, Any]] = []
    control_gaps_map: Dict[str, List[str]] = {}
    recommendations_set: List[str] = []

    for d in decisions:
        tech_meta = (
            next((t for t in pb.techniques if t.step_number == d.step_number), None)
            if pb
            else None
        )
        technique_results.append(
            {
                "step_number": d.step_number,
                "technique_id": d.expected_technique_id,
                "technique_name": d.expected_technique_name,
                "tactic": d.tactic,
                "detection_success": d.detection_success,
                "technique_correct": d.technique_correct,
                "indicator_identified": d.indicator_correct,
                "response_correct": d.response_correct,
                "score": d.score,
                "max_score": d.max_score,
                "sigma_reference": d.sigma_reference,
            }
        )

        if d.missed_indicator:
            missed_indicators.append(
                {
                    "step_number": d.step_number,
                    "technique_id": d.expected_technique_id,
                    "technique_name": d.expected_technique_name,
                    "expected_indicator": d.expected_indicator,
                    "selected_indicator": d.submitted_indicator,
                    "associated_evidence": tech_meta.event_source if tech_meta else "Synthetic Telemetry",
                    "suggested_improvement": tech_meta.recommendation if tech_meta else "Review correlated SIEM telemetry.",
                }
            )

        if not d.detection_success or not d.response_correct:
            gap_cat = tech_meta.control_gap_category if tech_meta else "Monitoring recognition gap"
            control_gaps_map.setdefault(gap_cat, []).append(d.expected_technique_id)
            rec = tech_meta.recommendation if tech_meta else "Improve analyst investigation procedures."
            if rec not in recommendations_set:
                recommendations_set.append(rec)

    if not recommendations_set:
        recommendations_set.append(
            "Maintain strong detection engineering practices and periodically revalidate playbooks."
        )

    control_gaps = [
        {
            "category": cat,
            "affected_techniques": techs,
            "training_note": "Training-derived gap based on learner decisions; not a verified production control failure.",
        }
        for cat, techs in control_gaps_map.items()
    ]

    report_id = f"RPT-{uuid.uuid4().hex[:8].upper()}"
    generated_at = utcnow_iso()

    # RiskView360 PS 3.1 compatible structured payload
    payload: Dict[str, Any] = {
        "schema_version": SCHEMA_VERSION,
        "report_version": APP_VERSION,
        "report_title": "PWNDORA BASLab – CONTROL EFFECTIVENESS REPORT",
        "report_id": report_id,
        "simulation_id": session.id,
        "playbook_id": session.playbook_id,
        "playbook_name": pb.name if pb else session.playbook_id,
        "learner_id": session.learner_id,
        "session_date": session.started_at.isoformat() if session.started_at else generated_at,
        "completion_status": session.status,
        "generated_at": generated_at,
        "integration_target": "RiskView360 (PS 3.1 Local JSON Export Contract)",
        "summary": {
            "total_events": result.total_events,
            "correctly_detected_events": result.detected_events,
            "undetected_events": result.undetected_events,
            "detection_rate": result.detection_rate,
            "technique_accuracy": result.technique_accuracy,
            "indicator_accuracy": result.indicator_accuracy,
            "response_accuracy": result.response_accuracy,
            "total_score": result.total_score,
            "max_score": result.max_score,
            "overall_score": result.average_score,
        },
        "detection_metrics": {
            "total_detection_opportunities": result.total_events,
            "successful_detections": result.detected_events,
            "missed_detections": result.undetected_events,
            "overall_detection_rate": result.detection_rate,
            "formula": "(Successfully Detected Events / Total Detection Opportunities) * 100",
        },
        "response_metrics": {
            "response_accuracy": result.response_accuracy,
            "correct_responses": sum(1 for d in decisions if d.response_correct),
            "total_responses": len(decisions),
        },
        "technique_results": technique_results,
        "missed_indicators": missed_indicators,
        "control_gaps": control_gaps,
        "recommendations": recommendations_set,
    }

    report = GeneratedReport(
        id=report_id,
        session_id=session.id,
        playbook_id=session.playbook_id,
        report_version=APP_VERSION,
        schema_version=SCHEMA_VERSION,
        report_payload=payload,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


def compare_sessions(
    db: Session,
    run_a_id: str,
    run_b_id: str,
) -> SessionComparison:
    sess_a = db.query(SimulationSession).filter(SimulationSession.id == run_a_id).first()
    sess_b = db.query(SimulationSession).filter(SimulationSession.id == run_b_id).first()
    if not sess_a or not sess_b:
        raise HTTPException(status_code=404, detail="One or both simulation sessions not found.")
    if sess_a.status != "COMPLETED" or sess_b.status != "COMPLETED":
        raise HTTPException(status_code=400, detail="Both sessions must be COMPLETED to compare.")
    if sess_a.playbook_id != sess_b.playbook_id:
        raise HTTPException(status_code=400, detail="Both sessions must belong to the same playbook.")

    rep_a = db.query(GeneratedReport).filter(GeneratedReport.session_id == run_a_id).first()
    rep_b = db.query(GeneratedReport).filter(GeneratedReport.session_id == run_b_id).first()
    if not rep_a or not rep_b:
        raise HTTPException(status_code=404, detail="Reports missing for one or both sessions.")

    sum_a = rep_a.report_payload["summary"]
    sum_b = rep_b.report_payload["summary"]
    improvement = round(sum_b["detection_rate"] - sum_a["detection_rate"], 1)

    if improvement > 0:
        trend = "IMPROVED"
    elif improvement < 0:
        trend = "DECLINED"
    else:
        trend = "UNCHANGED"

    tech_a_map = {t["technique_id"]: t for t in rep_a.report_payload["technique_results"]}
    tech_b_map = {t["technique_id"]: t for t in rep_b.report_payload["technique_results"]}

    technique_comparison = []
    for tid, tb in tech_b_map.items():
        ta = tech_a_map.get(tid, {})
        technique_comparison.append(
            {
                "technique_id": tid,
                "technique_name": tb["technique_name"],
                "tactic": tb["tactic"],
                "run_a_detected": ta.get("detection_success", False),
                "run_b_detected": tb.get("detection_success", False),
                "run_a_score": ta.get("score", 0),
                "run_b_score": tb.get("score", 0),
                "score_delta": tb.get("score", 0) - ta.get("score", 0),
            }
        )

    payload = {
        "playbook_id": sess_a.playbook_id,
        "run_a": {"session_id": run_a_id, "learner_id": sess_a.learner_id, "summary": sum_a},
        "run_b": {"session_id": run_b_id, "learner_id": sess_b.learner_id, "summary": sum_b},
        "detection_improvement": improvement,
        "score_improvement": round(sum_b["overall_score"] - sum_a["overall_score"], 1),
        "response_improvement": round(sum_b["response_accuracy"] - sum_a["response_accuracy"], 1),
        "trend": trend,
        "technique_comparison": technique_comparison,
        "note": "Reflects change in learner training performance between Run A and Run B, not independently verified production control changes.",
    }

    comp_id = f"CMP-{uuid.uuid4().hex[:8].upper()}"
    comp = SessionComparison(
        id=comp_id,
        run_a_session_id=run_a_id,
        run_b_session_id=run_b_id,
        playbook_id=sess_a.playbook_id,
        detection_improvement=improvement,
        comparison_payload=payload,
    )
    db.add(comp)
    db.commit()
    db.refresh(comp)
    return comp
