from pathlib import Path

from karting.app.config import Settings
from karting.app import version as karting_version


def test_overlay_root_matches_parapente_backend_path():
    assert Settings().overlay_root == Path("/app/gopro-overlay")


def test_karting_version_uses_shared_deployment_version(monkeypatch):
    expected = {
        "version": "2026.12.24.3",
        "build_date": "2026.12.24",
        "build_number": 3,
        "release_notes_url": None,
    }
    monkeypatch.setattr(karting_version, "get_version_payload", lambda: expected)

    assert karting_version.get_app_version() == expected
