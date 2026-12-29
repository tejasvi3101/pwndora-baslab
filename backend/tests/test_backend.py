from fastapi.testclient import TestClient

from app.main import app
from app.services.scoring_engine import calculate_step_score
from app.services.playbook_service import playbook_service

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "healthy"
    assert body["playbooks_loaded"] >= 3


def test_playbooks_loaded_without_answers():
    res = client.get("/api/playbooks")
    assert res.status_code == 200
    playbooks = res.json()
    assert len(playbooks) == 3
    for pb in playbooks:
        assert pb["total_steps"] == 5
        assert "techniques" not in pb  # answers stay server-side


def test_scoring_model_weights():
    full = calculate_step_score(True, True, True)
    assert full.score == 100
    assert full.detection_success is True

    partial = calculate_step_score(True, False, True)
    assert partial.score == 65
    assert partial.detection_success is False

    zero = calculate_step_score(False, False, False)
    assert zero.score == 0
    assert zero.detection_success is False


def test_full_simulation_workflow_and_report_export():
    start = client.post("/api/sessions", json={"playbook_id": "PB-01", "learner_id": "pytest.learner"})
    assert start.status_code == 200
    sess = start.json()
    sid = sess["session_id"]
    assert sess["current_step"] == 1

    # Prevent skipping ahead
    skip = client.post(
        f"/api/sessions/{sid}/submit",
        json={
            "step_number": 2,
            "technique_id": "T1059.001",
            "detection_indicator": "test",
            "defensive_response": "test",
        },
    )
    assert skip.status_code == 400

    # Complete all 5 steps using server-side internal playbook definition
    pb = playbook_service.get_internal("PB-01")
    for tech in pb.techniques:
        sub = client.post(
            f"/api/sessions/{sid}/submit",
            json={
                "step_number": tech.step_number,
                "technique_id": tech.technique_id,
                "detection_indicator": tech.detection_indicator,
                "defensive_response": tech.expected_response,
            },
        )
        assert sub.status_code == 200
        fb = sub.json()
        assert fb["score"] == 100
        assert fb["detection_success"] is True

    # Report generated automatically
    rep = client.get(f"/api/sessions/{sid}/report")
    assert rep.status_code == 200
    rdata = rep.json()
    assert rdata["summary"]["detection_rate"] == 100.0
    assert "schema_version" in rdata

    # JSON export
    exp = client.get(f"/api/sessions/{sid}/export")
    assert exp.status_code == 200
    assert "attachment" in exp.headers.get("content-disposition", "")


def test_mitre_and_sigma_endpoints():
    mitre = client.get("/api/mitre/techniques?search=PowerShell")
    assert mitre.status_code == 200
    assert any(t["technique_id"] == "T1059.001" for t in mitre.json())

    sigma = client.get("/api/sigma/rules")
    assert sigma.status_code == 200
    assert len(sigma.json()) >= 15
