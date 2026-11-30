"""C-21: persistent admission reservations, independent of GPU/model code."""

import sqlite3
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
from threading import Barrier

import pytest

from recon import expo_limits
from recon.expo_limits import ExpoLedger, ExpoLimits


@pytest.fixture
def limits(monkeypatch):
    monkeypatch.setattr(expo_limits.time, "time", lambda: 1000)
    return ExpoLimits(900, 1200, 100, 6, 3, 3, 10, 20, 30)


def test_missing_ledger_and_invalid_limits_fail_closed(tmp_path, limits):
    with pytest.raises(ValueError):
        replace(limits, ends_at=20_000)
    with pytest.raises(ValueError):
        replace(limits, attempts=0)
    with pytest.raises(ValueError):
        replace(limits, bytes_per_frame=25)
    with pytest.raises(sqlite3.OperationalError):
        # Provisioning must be explicit; a restart must not recreate a budget.
        ExpoLedger(tmp_path / "missing.sqlite", limits)


def test_restart_cannot_reset_attempts_or_configuration(tmp_path, limits):
    path = tmp_path / "window.sqlite"
    ledger = ExpoLedger.initialize(path, limits)
    for _ in range(limits.attempts):
        assert (
            ledger.reserve_session("unknown", known_order=False) == "order_code_unknown"
        )
    restarted = ExpoLedger(path, limits)
    assert restarted.reserve_session("valid", known_order=True) == "expo_limit"
    with pytest.raises(FileExistsError):
        ExpoLedger.initialize(path, limits)
    with pytest.raises(ValueError):
        ExpoLedger(path, replace(limits, attempts=10))


def test_atomic_session_and_finish(tmp_path, limits):
    path = tmp_path / "window.sqlite"
    ExpoLedger.initialize(path, limits)
    barrier = Barrier(2)

    def reserve(session_id):
        ledger = ExpoLedger(path, limits)
        barrier.wait()
        return session_id, ledger.reserve_session(session_id, known_order=True)

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(reserve, ("first", "second")))
    assert {result for _, result in results} == {None, "expo_busy"}
    session_id = next(sid for sid, result in results if result is None)
    ledger = ExpoLedger(path, limits)
    assert ledger.begin_reconstruction(session_id) is None
    assert ledger.begin_reconstruction(session_id) == "expo_session_inactive"
    assert ledger.reserve_session("third", known_order=True) == "expo_busy"
    assert ledger.release_drained("not-active") is False
    assert ledger.release_drained(session_id) is True
    assert ledger.reserve_session("third", known_order=True) is None


def test_upload_limits_persist_across_sessions_and_restart(tmp_path, limits):
    path = tmp_path / "window.sqlite"
    ledger = ExpoLedger.initialize(path, limits)
    assert ledger.reserve_session("one", known_order=True) is None
    assert ledger.reserve_frame("one", 11) == "expo_limit"
    assert ledger.reserve_frame("one", 10) is None
    assert ledger.reserve_frame("one", 10) is None
    assert ledger.reserve_frame("one", 1) == "expo_limit"
    assert ledger.release_drained("one")
    ledger = ExpoLedger(path, limits)
    assert ledger.reserve_session("two", known_order=True) is None
    assert ledger.reserve_frame("two", 10) is None
    assert ledger.reserve_frame("two", 1) == "expo_limit"


def test_frame_count_and_session_count(tmp_path, limits):
    ledger = ExpoLedger.initialize(tmp_path / "window.sqlite", limits)
    for index in range(3):
        session_id = str(index)
        assert ledger.reserve_session(session_id, known_order=True) is None
        for _ in range(3):
            assert ledger.reserve_frame(session_id, 1) is None
        assert ledger.reserve_frame(session_id, 1) == "expo_limit"
        assert ledger.release_drained(session_id)
    assert ledger.reserve_session("four", known_order=True) == "expo_limit"


def test_expiry_does_not_release_running_work(tmp_path, limits, monkeypatch):
    ledger = ExpoLedger.initialize(tmp_path / "window.sqlite", limits)
    assert ledger.reserve_session("one", known_order=True) is None
    monkeypatch.setattr(expo_limits.time, "time", lambda: 1100)
    assert ledger.reserve_frame("one", 1) == "expo_session_inactive"
    assert ledger.begin_reconstruction("one") == "expo_session_inactive"
    assert ledger.reserve_session("two", known_order=True) == "expo_busy"
    assert ledger.release_drained("one")
    assert ledger.reserve_session("two", known_order=True) is None
    assert ledger.begin_reconstruction("two") is None
    monkeypatch.setattr(expo_limits.time, "time", lambda: 1200)
    assert ledger.reserve_session("three", known_order=True) == "expo_window_closed"
    assert ledger.release_drained("two")
    assert ledger.reserve_session("three", known_order=True) == "expo_window_closed"


def test_gemini_reservations_isolate_lanes_and_survive_restart(tmp_path, limits):
    limits = replace(
        limits,
        gemini_agent_calls_per_session=2,
        gemini_agent_calls_per_window=3,
        gemini_agent_tokens_per_session=20,
        gemini_agent_tokens_per_window=30,
        gemini_vlm_calls_per_session=3,
        gemini_vlm_calls_per_window=6,
        gemini_vlm_tokens_per_session=60,
        gemini_vlm_tokens_per_window=120,
    )
    path = tmp_path / "window.sqlite"
    ledger = ExpoLedger.initialize(path, limits)
    assert ledger.reserve_session("one", known_order=True) is None
    assert ledger.reserve_gemini("one", "agent", 10) is None
    assert ledger.reserve_gemini("one", "agent", 10) is None
    assert ledger.reserve_gemini("one", "agent", 1) == "expo_limit"
    assert ledger.reserve_gemini("one", "vlm", 20) is None
    assert ledger.begin_reconstruction("one") is None
    assert ledger.reserve_gemini("one", "agent", 1) == "expo_session_inactive"
    assert ledger.reserve_gemini("one", "vlm", 20) is None
    assert ledger.release_drained("one")
    ledger = ExpoLedger(path, limits)
    assert ledger.reserve_session("two", known_order=True) is None
    assert ledger.reserve_gemini("one", "vlm", 1) == "expo_session_inactive"
    assert ledger.reserve_gemini("two", "agent", 11) == "expo_limit"
    assert ledger.reserve_gemini("two", "agent", 10) is None
    assert ledger.reserve_gemini("two", "agent", 1) == "expo_limit"
    assert ledger.reserve_gemini("two", "vlm", 20) is None


def test_gemini_budget_atomic_and_disabled_by_default(tmp_path, limits):
    disabled = ExpoLedger.initialize(tmp_path / "disabled.sqlite", limits)
    assert disabled.reserve_session("one", known_order=True) is None
    assert disabled.reserve_gemini("one", "agent", 1) == "expo_limit"
    with pytest.raises(ValueError):
        replace(limits, gemini_agent_calls_per_session=1)
    limits = replace(
        limits,
        gemini_agent_calls_per_session=1,
        gemini_agent_calls_per_window=1,
        gemini_agent_tokens_per_session=10,
        gemini_agent_tokens_per_window=10,
    )
    path = tmp_path / "enabled.sqlite"
    ledger = ExpoLedger.initialize(path, limits)
    assert ledger.reserve_session("one", known_order=True) is None
    barrier = Barrier(2)

    def reserve(_):
        other = ExpoLedger(path, limits)
        barrier.wait()
        return other.reserve_gemini("one", "agent", 10)

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(reserve, range(2)))
    assert set(results) == {None, "expo_limit"}


def test_gemini_settlement_is_once_only_and_never_refunds_calls(tmp_path, limits):
    limits = replace(
        limits,
        gemini_agent_calls_per_session=2,
        gemini_agent_calls_per_window=2,
        gemini_agent_tokens_per_session=100,
        gemini_agent_tokens_per_window=100,
    )
    path = tmp_path / "window.sqlite"
    ledger = ExpoLedger.initialize(path, limits)
    assert ledger.reserve_session("one", known_order=True) is None
    assert ledger.reserve_gemini("one", "agent", 100, attempt_id="a") is None
    assert not ledger.settle_gemini("a", 101)
    assert not ledger.settle_gemini("a", 0)
    assert ledger.reserve_gemini("one", "agent", 1) == "expo_limit"
    ledger = ExpoLedger(path, limits)
    assert ledger.settle_gemini("a", 10)
    assert not ledger.settle_gemini("a", 1)
    assert ledger.reserve_gemini("one", "agent", 90, attempt_id="b") is None
    assert ledger.settle_gemini("b", 1)
    assert ledger.reserve_gemini("one", "agent", 1) == "expo_limit"
