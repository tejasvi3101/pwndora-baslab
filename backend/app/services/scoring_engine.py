from dataclasses import dataclass
from app.core.config import SCORE_INDICATOR, SCORE_RESPONSE, SCORE_TECHNIQUE


@dataclass
class ScoreResult:
    score: int
    max_score: int
    detection_success: bool


def calculate_step_score(
    technique_correct: bool,
    indicator_correct: bool,
    response_correct: bool,
) -> ScoreResult:
    """Transparent 40 / 35 / 25 scoring model.
    detection_success is True only when both technique AND indicator are identified correctly.
    """
    score = 0
    if technique_correct:
        score += SCORE_TECHNIQUE
    if indicator_correct:
        score += SCORE_INDICATOR
    if response_correct:
        score += SCORE_RESPONSE

    detection_success = technique_correct and indicator_correct
    return ScoreResult(score=score, max_score=100, detection_success=detection_success)
