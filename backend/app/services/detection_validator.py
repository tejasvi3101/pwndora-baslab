from dataclasses import dataclass
from typing import Optional

from app.schemas.schemas import PlaybookTechniqueSchema
from app.services.scoring_engine import calculate_step_score


@dataclass
class ValidationOutcome:
    technique_correct: bool
    indicator_correct: bool
    response_correct: bool
    detection_success: bool
    score: int
    max_score: int
    missed_indicator: Optional[str]


def validate_decision(
    expected: PlaybookTechniqueSchema,
    submitted_technique_id: str,
    submitted_indicator: str,
    submitted_response: str,
) -> ValidationOutcome:
    """Server-side validation comparing learner submission against expected playbook step."""
    technique_correct = (
        submitted_technique_id.strip().upper() == expected.technique_id.strip().upper()
    )
    indicator_correct = (
        submitted_indicator.strip().lower() == expected.detection_indicator.strip().lower()
    )
    response_correct = (
        submitted_response.strip().lower() == expected.expected_response.strip().lower()
    )

    score_result = calculate_step_score(
        technique_correct=technique_correct,
        indicator_correct=indicator_correct,
        response_correct=response_correct,
    )

    missed_indicator = None if indicator_correct else expected.detection_indicator

    return ValidationOutcome(
        technique_correct=technique_correct,
        indicator_correct=indicator_correct,
        response_correct=response_correct,
        detection_success=score_result.detection_success,
        score=score_result.score,
        max_score=score_result.max_score,
        missed_indicator=missed_indicator,
    )
