"""Local calendar event storage on the canonical personal database."""
from datetime import datetime, timezone
import sqlite3
from uuid import UUID

from app.database import Database


def instant(value: datetime) -> str:
    return value.astimezone(timezone.utc).isoformat(timespec="microseconds")


class CalendarEvents:
    def __init__(self, database: Database) -> None:
        self.database = database

    @staticmethod
    def _row(conn: sqlite3.Connection, identity: UUID) -> sqlite3.Row | None:
        return conn.execute(
            "SELECT * FROM personal_calendar_events WHERE id=? AND deleted_at IS NULL",
            (str(identity),),
        ).fetchone()

    def listing(self, start: datetime, end: datetime, limit: int, offset: int) -> list[dict]:
        with self.database.transaction() as conn:
            return [dict(row) for row in conn.execute(
                """SELECT * FROM personal_calendar_events
                   WHERE deleted_at IS NULL AND starts_at < ? AND ends_at > ?
                   ORDER BY starts_at, id LIMIT ? OFFSET ?""",
                (instant(end), instant(start), limit, offset),
            )]

    def create(self, identity: UUID, title: str, start: datetime, end: datetime) -> dict:
        values = (title, instant(start), instant(end))
        now = instant(datetime.now(timezone.utc))
        with self.database.transaction() as conn:
            cursor = conn.execute(
                """INSERT INTO personal_calendar_events
                   (id, title, starts_at, ends_at, created_at, updated_at, revision)
                   VALUES (?, ?, ?, ?, ?, ?, 1) ON CONFLICT(id) DO NOTHING""",
                (str(identity), *values, now, now),
            )
            row = self._row(conn, identity)
            if row is None or (cursor.rowcount == 0 and (
                row["revision"] != 1 or (row["title"], row["starts_at"], row["ends_at"]) != values
            )):
                raise ValueError("calendar_revision_conflict")
            return dict(row)

    def update(self, identity: UUID, revision: int, title: str, start: datetime, end: datetime) -> dict:
        with self.database.transaction() as conn:
            cursor = conn.execute(
                """UPDATE personal_calendar_events
                   SET title=?, starts_at=?, ends_at=?, revision=revision+1, updated_at=?
                   WHERE id=? AND revision=? AND deleted_at IS NULL""",
                (title, instant(start), instant(end), instant(datetime.now(timezone.utc)), str(identity), revision),
            )
            if cursor.rowcount != 1:
                raise ValueError("calendar_revision_conflict")
            return dict(self._row(conn, identity))

    def delete(self, identity: UUID, revision: int) -> None:
        now = instant(datetime.now(timezone.utc))
        with self.database.transaction() as conn:
            cursor = conn.execute(
                """UPDATE personal_calendar_events
                   SET title='', deleted_at=?, updated_at=?, revision=revision+1
                   WHERE id=? AND revision=? AND deleted_at IS NULL""",
                (now, now, str(identity), revision),
            )
            if cursor.rowcount != 1:
                raise ValueError("calendar_revision_conflict")
