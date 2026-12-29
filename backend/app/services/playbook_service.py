import json
from typing import Dict, List, Optional
from sqlalchemy.orm import Session

from app.core.config import PLAYBOOKS_PATH
from app.models.entities import PlaybookRecord
from app.schemas.schemas import PlaybookSchema, PlaybookSummary


class PlaybookService:
    """Loads, validates, and serves BAS training playbooks.
    Expected answers are NEVER exposed in public playbook endpoints.
    """

    def __init__(self):
        self._playbooks: Dict[str, PlaybookSchema] = {}
        self.load()

    def load(self) -> None:
        if not PLAYBOOKS_PATH.exists():
            raise FileNotFoundError(f"Playbooks file not found at {PLAYBOOKS_PATH}")

        raw_data = json.loads(PLAYBOOKS_PATH.read_text(encoding="utf-8"))
        if not isinstance(raw_data, list):
            raise ValueError("playbooks.json must contain a JSON array of playbooks")

        validated: Dict[str, PlaybookSchema] = {}
        for item in raw_data:
            pb = PlaybookSchema.model_validate(item)
            if pb.total_steps != len(pb.techniques):
                raise ValueError(
                    f"Playbook {pb.id} total_steps ({pb.total_steps}) does not match "
                    f"number of techniques ({len(pb.techniques)})"
                )
            step_nums = [t.step_number for t in pb.techniques]
            if step_nums != list(range(1, pb.total_steps + 1)):
                raise ValueError(
                    f"Playbook {pb.id} step numbers must be sequential starting at 1"
                )
            validated[pb.id] = pb

        self._playbooks = validated

    def sync_to_db(self, db: Session) -> None:
        for pb in self._playbooks.values():
            tactics = list(dict.fromkeys(t.tactic for t in pb.techniques))
            existing = db.query(PlaybookRecord).filter(PlaybookRecord.id == pb.id).first()
            if existing:
                existing.name = pb.name
                existing.category = pb.category
                existing.description = pb.description
                existing.difficulty = pb.difficulty
                existing.estimated_duration = pb.estimated_duration
                existing.total_steps = pb.total_steps
                existing.version = pb.version
                existing.objectives = pb.objectives
                existing.tactics = tactics
            else:
                db.add(
                    PlaybookRecord(
                        id=pb.id,
                        name=pb.name,
                        category=pb.category,
                        description=pb.description,
                        difficulty=pb.difficulty,
                        estimated_duration=pb.estimated_duration,
                        total_steps=pb.total_steps,
                        version=pb.version,
                        objectives=pb.objectives,
                        tactics=tactics,
                    )
                )
        db.commit()

    def list_summaries(self) -> List[PlaybookSummary]:
        summaries = []
        for pb in self._playbooks.values():
            tactics = list(dict.fromkeys(t.tactic for t in pb.techniques))
            summaries.append(
                PlaybookSummary(
                    id=pb.id,
                    name=pb.name,
                    category=pb.category,
                    description=pb.description,
                    difficulty=pb.difficulty,
                    objectives=pb.objectives,
                    estimated_duration=pb.estimated_duration,
                    total_steps=pb.total_steps,
                    tactics=tactics,
                    version=pb.version,
                )
            )
        return summaries

    def get_summary(self, playbook_id: str) -> Optional[PlaybookSummary]:
        pb = self._playbooks.get(playbook_id)
        if not pb:
            return None
        tactics = list(dict.fromkeys(t.tactic for t in pb.techniques))
        return PlaybookSummary(
            id=pb.id,
            name=pb.name,
            category=pb.category,
            description=pb.description,
            difficulty=pb.difficulty,
            objectives=pb.objectives,
            estimated_duration=pb.estimated_duration,
            total_steps=pb.total_steps,
            tactics=tactics,
            version=pb.version,
        )

    def get_internal(self, playbook_id: str) -> Optional[PlaybookSchema]:
        """Server-side only: includes expected answers for validation."""
        return self._playbooks.get(playbook_id)


playbook_service = PlaybookService()
