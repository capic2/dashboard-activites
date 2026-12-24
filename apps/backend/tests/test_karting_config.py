from pathlib import Path

from karting.app import main as karting_main
from karting.app.config import Settings


def test_overlay_root_matches_parapente_backend_path():
    assert Settings().overlay_root == Path("/app/gopro-overlay")


def test_karting_version_uses_shared_deployment_version(monkeypatch):
    expected = {
        "version": "2026.12.24.3",
        "build_date": "2026.12.24",
        "build_number": 3,
        "release_notes_url": None,
    }
    monkeypatch.setattr(karting_main, "get_version_payload", lambda: expected)

    assert karting_main.get_app_version() == expected
