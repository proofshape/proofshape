"""Persistent admission ledger for an explicitly bounded C-21 expo window.

This is a service-side building block, not the public gateway. The API must
reserve before starting work and release only after all work has drained.
"""

from __future__ import annotations

import json
import os
import sqlite3
import time
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import asdict, dataclass
from pathlib import Path


@dataclass(frozen=True)
class ExpoLimits:
    """Operator-supplied limits; no public-mode defaults."""

    starts_at: int
    ends_at: int
    capture_ttl_s: int
    attempts: int
    sessions: int
    frames_per_session: int
    bytes_per_frame: int
    bytes_per_session: int
    bytes_per_window: int
    requests_per_window: int = 1000
    requests_per_second: int = 10
    model_bytes: int = 20_000_000

    def __post_init__(self) -> None:
        if any(type(value) is not int or value <= 0 for value in asdict(self).values()):
            raise ValueError("Expo limits must be positive integers")
        duration = self.ends_at - self.starts_at
        if not 0 < duration <= 4 * 60 * 60:
            raise ValueError("Expo window must be positive and at most four hours")
        if self.capture_ttl_s > duration:
            raise ValueError("Capture timeout exceeds the window")
        if self.sessions > self.attempts or self.frames_per_session < 3:
            raise ValueError("Invalid session or frame budget")
        if not self.bytes_per_frame <= self.bytes_per_session <= self.bytes_per_window:
            raise ValueError("Invalid upload budgets")


class ExpoLedger:
    """Atomic reservations, retained on the persistent volume across restarts."""

    def __init__(self, path: Path, limits: ExpoLimits):
        self.path = path.resolve()
        self.limits = limits
        self.config = json.dumps(asdict(limits), sort_keys=True)
        # Opening an absent/corrupt ledger must not silently recreate its budget.
        with self._transaction():
            pass

    @classmethod
    def initialize(cls, path: Path, limits: ExpoLimits) -> ExpoLedger:
        """Explicit operator provisioning; never overwrite an existing ledger."""
        path = path.resolve()
        fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        os.close(fd)
        with sqlite3.connect(path) as db:
            db.execute(
                """
                CREATE TABLE window (
                    id INTEGER PRIMARY KEY CHECK (id = 1),
                    config TEXT NOT NULL,
                    attempts INTEGER NOT NULL DEFAULT 0,
                    sessions INTEGER NOT NULL DEFAULT 0,
                    total_bytes INTEGER NOT NULL DEFAULT 0,
                    requests INTEGER NOT NULL DEFAULT 0,
                    rate_second INTEGER NOT NULL DEFAULT 0,
                    rate_count INTEGER NOT NULL DEFAULT 0,
                    active TEXT,
                    phase TEXT,
                    deadline REAL,
                    frames INTEGER NOT NULL DEFAULT 0,
                    session_bytes INTEGER NOT NULL DEFAULT 0
                )
                """
            )
            db.execute("CREATE TABLE issued_sessions (id TEXT PRIMARY KEY)")
            db.execute(
                "INSERT INTO window (id, config) VALUES (1, ?)",
                (json.dumps(asdict(limits), sort_keys=True),),
            )
        return cls(path, limits)

    @contextmanager
    def _transaction(self) -> Iterator[tuple[sqlite3.Connection, sqlite3.Row]]:
        # BEGIN IMMEDIATE serializes check + reserve across concurrent requests,
        # even if two ledger instances point at the same persistent database.
        db = sqlite3.connect(self.path.as_uri() + "?mode=rw", uri=True)
        db.row_factory = sqlite3.Row
        try:
            with db:
                db.execute("BEGIN IMMEDIATE")
                row = db.execute("SELECT * FROM window WHERE id = 1").fetchone()
                if row is None or row["config"] != self.config:
                    raise ValueError("Expo ledger configuration mismatch")
                yield db, row
        finally:
            db.close()

    def _open(self, now: float) -> bool:
        return self.limits.starts_at <= now < self.limits.ends_at

    def reserve_session(self, session_id: str, *, known_order: bool) -> str | None:
        """Charge every attempt, including busy/unknown-order requests."""
        with self._transaction() as (db, row):
            now = time.time()
            if not self._open(now):
                return "expo_window_closed"
            if row["attempts"] >= self.limits.attempts:
                return "expo_limit"
            db.execute("UPDATE window SET attempts = attempts + 1 WHERE id = 1")
            if not known_order:
                return "order_code_unknown"
            if not session_id:
                raise ValueError("Session reservation needs an identifier")
            if row["active"] is not None:
                return "expo_busy"
            if row["sessions"] >= self.limits.sessions:
                return "expo_limit"
            db.execute(
                """
                UPDATE window SET sessions = sessions + 1, active = ?,
                    phase = 'capturing', deadline = ?, frames = 0, session_bytes = 0
                WHERE id = 1
                """,
                (session_id, min(now + self.limits.capture_ttl_s, self.limits.ends_at)),
            )
            db.execute("INSERT INTO issued_sessions (id) VALUES (?)", (session_id,))
            return None

    def issued_session(self, session_id: str) -> bool:
        with self._transaction() as (db, _):
            return (
                db.execute(
                    "SELECT id FROM issued_sessions WHERE id = ?", (session_id,)
                ).fetchone()
                is not None
            )

    def window_open(self) -> bool:
        return self._open(time.time())

    def reserve_request(self) -> str | None:
        """Global authenticated ingress rate and total, persisted across restarts."""
        with self._transaction() as (db, row):
            now = time.time()
            if not self._open(now):
                return "expo_window_closed"
            if row["requests"] >= self.limits.requests_per_window:
                return "expo_limit"
            second = int(now)
            # Clock rollback does not grant another burst.
            if second < row["rate_second"]:
                return "expo_limit"
            count = row["rate_count"] if second == row["rate_second"] else 0
            db.execute("UPDATE window SET requests = requests + 1 WHERE id = 1")
            if count >= self.limits.requests_per_second:
                return "expo_limit"
            db.execute(
                "UPDATE window SET rate_second = ?, rate_count = ? WHERE id = 1",
                (second, count + 1),
            )
            return None

    def reserve_frame(self, session_id: str, size: int) -> str | None:
        """Reserve before persisting a frame; failed/retried work is not refunded."""
        if type(size) is not int or size <= 0:
            raise ValueError("Frame size must be a positive integer")
        with self._transaction() as (db, row):
            now = time.time()
            if not self._open(now):
                return "expo_window_closed"
            if (
                row["active"] != session_id
                or row["phase"] != "capturing"
                or now >= row["deadline"]
            ):
                return "expo_session_inactive"
            if (
                size > self.limits.bytes_per_frame
                or row["frames"] >= self.limits.frames_per_session
                or row["session_bytes"] + size > self.limits.bytes_per_session
                or row["total_bytes"] + size > self.limits.bytes_per_window
            ):
                return "expo_limit"
            db.execute(
                """
                UPDATE window SET frames = frames + 1,
                    session_bytes = session_bytes + ?, total_bytes = total_bytes + ?
                WHERE id = 1
                """,
                (size, size),
            )
            return None

    def begin_reconstruction(self, session_id: str) -> str | None:
        """Only one caller can transition the active capture to reconstruction."""
        with self._transaction() as (db, row):
            now = time.time()
            if not self._open(now):
                return "expo_window_closed"
            if (
                row["active"] != session_id
                or row["phase"] != "capturing"
                or now >= row["deadline"]
            ):
                return "expo_session_inactive"
            db.execute("UPDATE window SET phase = 'reconstructing' WHERE id = 1")
            return None

    def release_expired_capture(self, session_id: str) -> bool:
        """Release only a capture owned by a drained, serialized service caller.

        A reconstruction is never freed based on its clock alone.
        """
        with self._transaction() as (db, row):
            if (
                row["active"] != session_id
                or row["phase"] != "capturing"
                or time.time() < row["deadline"]
            ):
                return False
            db.execute(
                "UPDATE window SET active = NULL, phase = NULL, deadline = NULL WHERE id = 1"
            )
            return True

    def release_drained(self, session_id: str) -> bool:
        """Caller must prove all frame/agent/reconstruction work has drained.

        Expiry alone is deliberately not release: a timed-out GPU job might
        still be running. The future service integration must coordinate the
        drain, including restart recovery, before calling this method.
        """
        with self._transaction() as (db, row):
            if row["active"] != session_id:
                return False
            db.execute(
                "UPDATE window SET active = NULL, phase = NULL, deadline = NULL WHERE id = 1"
            )
            return True
