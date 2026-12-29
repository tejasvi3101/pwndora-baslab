from sqlalchemy.orm import Session

from app.models.entities import (
    GeneratedReport,
    LearnerDecision,
    SessionComparison,
    SimulationResult,
    SimulationSession,
    SimulationStep,
)
from app.schemas.schemas import SubmitDecisionRequest
from app.services.playbook_service import playbook_service
from app.services.simulation_engine import create_session, submit_decision


def seed_demo_data(db: Session) -> None:
    """Seeds clearly labelled demo simulation sessions if no sessions exist."""
    existing_count = db.query(SimulationSession).count()
    if existing_count > 0:
        return

    # Demo Run 1: PB-01 partial accuracy (60% detection)
    _create_demo_run(
        db=db,
        playbook_id="PB-01",
        learner_id="demo.analyst.1",
        correct_mask=[True, True, False, True, False],
        resp_mask=[True, True, True, False, True],
    )
    # Demo Run 2: PB-01 improved run (100% detection) - great for Playbook Comparison Mode
    _create_demo_run(
        db=db,
        playbook_id="PB-01",
        learner_id="demo.analyst.1",
        correct_mask=[True, True, True, True, True],
        resp_mask=[True, True, True, True, True],
    )
    # Demo Run 3: PB-02 identity scenario (80% detection)
    _create_demo_run(
        db=db,
        playbook_id="PB-02",
        learner_id="demo.analyst.2",
        correct_mask=[True, True, True, False, True],
        resp_mask=[True, True, True, True, True],
    )
    # Demo Run 4: PB-03 data security scenario (60% detection)
    _create_demo_run(
        db=db,
        playbook_id="PB-03",
        learner_id="demo.analyst.3",
        correct_mask=[True, False, True, True, False],
        resp_mask=[True, True, False, True, True],
    )


def _create_demo_run(
    db: Session,
    playbook_id: str,
    learner_id: str,
    correct_mask: list[bool],
    resp_mask: list[bool],
) -> None:
    pb = playbook_service.get_internal(playbook_id)
    if not pb:
        return
    session = create_session(db, playbook_id=playbook_id, learner_id=learner_id, is_demo=True)
    for idx, tech in enumerate(pb.techniques):
        is_corr = correct_mask[idx] if idx < len(correct_mask) else True
        is_resp = resp_mask[idx] if idx < len(resp_mask) else True
        wrong_indicator = next(
            (opt for opt in tech.indicator_options if opt != tech.detection_indicator),
            tech.detection_indicator,
        )
        wrong_response = next(
            (opt for opt in tech.response_options if opt != tech.expected_response),
            tech.expected_response,
        )
        submit_decision(
            db=db,
            session_id=session.id,
            payload=SubmitDecisionRequest(
                step_number=tech.step_number,
                technique_id=tech.technique_id if is_corr else "T1055",
                detection_indicator=tech.detection_indicator if is_corr else wrong_indicator,
                defensive_response=tech.expected_response if is_resp else wrong_response,
            ),
        )


def reset_demo_data(db: Session) -> None:
    """Safely clears all demo sessions/reports without deleting playbook definitions."""
    db.query(SessionComparison).delete()
    db.query(GeneratedReport).delete()
    db.query(SimulationResult).delete()
    db.query(LearnerDecision).delete()
    db.query(SimulationStep).delete()
    db.query(SimulationSession).delete()
    db.commit()
    seed_demo_data(db)
