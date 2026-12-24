from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

from sqlalchemy import create_engine, inspect, text

from karting.app.schema_migrations import migrate_schema


def test_migrate_schema_adds_gpx_path_to_existing_sessions(tmp_path) -> None:
    database = create_engine(f"sqlite:///{tmp_path / 'karting.sqlite'}")
    with database.begin() as connection:
        connection.exec_driver_sql(
            "CREATE TABLE karting_sessions ("
            "id VARCHAR(36) PRIMARY KEY, title VARCHAR(255) NOT NULL, "
            "folder VARCHAR(1024) NOT NULL, osv_paths TEXT NOT NULL, "
            "render_status VARCHAR(32) NOT NULL)"
        )
        connection.exec_driver_sql(
            "INSERT INTO karting_sessions (id, title, folder, osv_paths, render_status) "
            "VALUES ('session-id', 'Karting', '', '[]', 'ready')"
        )

    barrier = Barrier(2)

    def run_migration() -> None:
        barrier.wait()
        migrate_schema(database)

    with ThreadPoolExecutor(max_workers=2) as executor:
        futures = [executor.submit(run_migration) for _ in range(2)]
        for future in futures:
            future.result()

    columns = {column["name"] for column in inspect(database).get_columns("karting_sessions")}
    assert "gpx_path" in columns
    with database.connect() as connection:
        row = connection.execute(
            text("SELECT title, gpx_path FROM karting_sessions WHERE id = 'session-id'")
        ).one()
    assert row == ("Karting", None)
