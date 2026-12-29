# PWNDORA BASLab

**Enterprise Breach & Attack Simulation Training Platform (Track: T-03 EPME)**

PWNDORA BASLab is a browser-based, synthetic cybersecurity training and control-validation platform built with **React + TypeScript + Tailwind CSS** and **Python + FastAPI + SQLite**.

> **Safety Notice:** All simulated events, attack narratives, Windows Event Logs, and Sysmon telemetry are **synthetic training telemetry**. No real attacks, exploits, or unauthorized actions are executed.

## Key Features
- **Security Operations Overview Dashboard** — Live metrics calculated from stored session data (Playbooks, Sessions, Detection Rate, Response Accuracy, Control Gaps, Scores) with interactive Recharts visualizations.
- **BAS Playbook Library** — 3 complete high-difficulty playbooks (`PB-01`, `PB-02`, `PB-03`), each with 5 sequential MITRE ATT&CK stages stored in `backend/data/playbooks.json`.
- **Step-by-Step Simulation Engine** — Backend-controlled sequential event release. Expected answers remain server-side; skipping steps, duplicate submissions, and post-completion edits are blocked.
- **Synthetic SIEM Log Viewer** — Expandable Windows Event Log & Sysmon telemetry with search/filter, JSON inspection, copy-to-clipboard, and clear `SYNTHETIC TRAINING TELEMETRY` labelling.
- **Detection Validation & Scoring Engine** — Transparent 40 / 35 / 25 scoring model (Technique 40 pts, Indicator 35 pts, Response 25 pts).
- **MITRE ATT&CK Explorer** — Supports mounting the official STIX bundle (`backend/data/enterprise-attack.json`) with a curated offline Enterprise ATT&CK fallback.
- **Sigma Detection Rules** — Mapped to each playbook stage with explicit `ILLUSTRATIVE TRAINING DETECTION LOGIC` labels where no official rule ID is referenced.
- **Control Effectiveness Reports & RiskView360 JSON Export (PS 3.1)** — Automatically generated on session completion with downloadable versioned JSON.
- **Playbook Comparison Mode** — Side-by-side Run A vs Run B comparison showing detection, score, and response deltas.
- **Demo Data Reset** — Safely reset demo sessions from the Settings page without touching playbook definitions.

## Quick Start (Docker Compose)
```bash
docker-compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API & Swagger Docs: `http://localhost:8000/docs`

## Local Development

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Run Backend Tests
```bash
cd backend
pytest
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```
- Open `http://localhost:5173` (proxies `/api` to `http://localhost:8000`).
