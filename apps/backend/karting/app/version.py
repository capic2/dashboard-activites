"""Karting deployment version adapter."""

from versioning import get_version_payload


def get_app_version() -> dict[str, int | str | None]:
    """Return the shared API deployment version used by every frontend."""
    return get_version_payload()
