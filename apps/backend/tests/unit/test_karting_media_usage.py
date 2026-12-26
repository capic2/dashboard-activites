from types import SimpleNamespace

from karting.app.media import session_local_video_paths


def session(
    *, main_video_source: str | None, overlay_layout_json: str | None = None
) -> SimpleNamespace:
    return SimpleNamespace(
        video_path="20260524/01/face.mp4",
        main_video_source=main_video_source,
        overlay_layout_json=overlay_layout_json,
    )


def test_local_video_is_not_in_use_when_session_uses_youtube() -> None:
    assert not session_local_video_paths(session(main_video_source="youtube"), "auto", None)


def test_local_video_is_in_use_when_session_uses_local_source() -> None:
    assert session_local_video_paths(session(main_video_source="session"), "youtube", None) == {
        "20260524/01/face.mp4"
    }


def test_local_video_is_in_use_when_visible_pip_uses_file_source() -> None:
    layout = '[{"type":"pip","visible":true,"source":"file:face"}]'

    assert session_local_video_paths(
        session(main_video_source="youtube", overlay_layout_json=layout), "auto", None
    ) == {"20260524/01/face.mp4"}


def test_hidden_local_pip_does_not_keep_local_video_in_use() -> None:
    layout = '[{"type":"pip","visible":false,"source":"file:role:arriere"}]'

    assert not session_local_video_paths(
        session(main_video_source="youtube", overlay_layout_json=layout), "auto", None
    )


def test_global_pip_layout_is_used_when_session_has_no_layout() -> None:
    layout = '[{"type":"pip","visible":true,"source":"file:face"}]'

    assert session_local_video_paths(
        session(main_video_source="youtube"), "youtube", layout
    ) == {"20260524/01/face.mp4"}


def test_visible_role_pip_protects_the_matching_neighbor_video(tmp_path) -> None:
    folder = tmp_path / "20260524" / "01"
    folder.mkdir(parents=True)
    (folder / "face.mp4").write_bytes(b"face")
    (folder / "arriere.mp4").write_bytes(b"rear")
    layout = '[{"type":"pip","visible":true,"source":"file:role:arriere"}]'

    assert session_local_video_paths(
        session(main_video_source="youtube", overlay_layout_json=layout),
        "auto",
        None,
        media_root=tmp_path,
    ) == {"20260524/01/arriere.mp4"}
