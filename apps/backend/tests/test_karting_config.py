from pathlib import Path

from karting.app.config import Settings


def test_overlay_root_matches_parapente_backend_path():
    assert Settings().overlay_root == Path("/app/gopro-overlay")
