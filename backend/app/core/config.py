import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = BASE_DIR / "data"
EXPORTS_DIR = BASE_DIR.parent / "exports" / "reports"

APP_NAME = "PWNDORA BASLab"
APP_VERSION = "1.0.0"
SCHEMA_VERSION = "1.0.0"

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    f"sqlite:///{(BASE_DIR / 'pwndora_baslab.db').as_posix()}",
)

PLAYBOOKS_PATH = DATA_DIR / "playbooks.json"
MITRE_STIX_PATH = DATA_DIR / "enterprise-attack.json"

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000",
    ).split(",")
    if origin.strip()
]

# Scoring weights (sum = 100)
SCORE_TECHNIQUE = 40
SCORE_INDICATOR = 35
SCORE_RESPONSE = 25
