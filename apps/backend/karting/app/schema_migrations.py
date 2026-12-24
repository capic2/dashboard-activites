from sqlalchemy import inspect

from .database import Base, engine


def migrate_schema(target_engine=engine) -> None:
    """Create Karting tables and add columns missing from existing databases."""
    # Import models so their tables are registered before create_all.
    from . import models  # noqa: F401

    with target_engine.connect() as connection:
        if connection.dialect.name == "sqlite":
            connection.exec_driver_sql("BEGIN IMMEDIATE")
        else:
            connection.begin()
        if connection.dialect.name == "postgresql":
            connection.exec_driver_sql(
                "SELECT pg_advisory_xact_lock(hashtext('karting_schema_migrations'))"
            )
        Base.metadata.create_all(bind=connection)
        columns = {column["name"] for column in inspect(connection).get_columns("karting_sessions")}
        for column, sql_type in (
            ("run_at", "VARCHAR(40)"),
            ("track", "VARCHAR(255)"),
            ("youtube_source_url", "VARCHAR(512)"),
            ("main_video_source", "VARCHAR(16)"),
            ("layout_id", "VARCHAR(255) NOT NULL DEFAULT 'layout_karting_1080.xml'"),
            ("overlay_layout_json", "TEXT"),
            ("gpx_offset_seconds", "FLOAT NOT NULL DEFAULT 0"),
            ("publish_after_render", "BOOLEAN NOT NULL DEFAULT 0"),
            ("gpx_path", "VARCHAR(2048)"),
        ):
            if column not in columns:
                connection.exec_driver_sql(
                    f"ALTER TABLE karting_sessions ADD COLUMN {column} {sql_type}"
                )
                columns.add(column)
        connection.commit()
