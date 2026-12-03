"""A-01: deterministic fake-client checks, no credentials or network."""

import json
import threading
import time
from types import SimpleNamespace

import pytest

from recon.expo_limits import GeminiBudgetRefused
from recon.vlm_check import (
    MODEL,
    GeminiInspector,
    VlmSupervisor,
    atomic_json,
    latest_checked,
    parse_response,
    sampled_indices,
    unchecked,
)


def reply(index=0, **changes):
    observation = {
        "same_part": None if index == 0 else True,
        "hands_occluding": False,
        "screen_photo": False,
        "lighting_adequate": True,
        "hint": "Keep the part visible.",
    }
    observation.update(changes)
    return SimpleNamespace(
        text=json.dumps(observation),
        model_version="returned-model-version",
        candidates=[SimpleNamespace(finish_reason="STOP")],
        prompt_feedback=None,
        usage_metadata=SimpleNamespace(prompt_token_count=10, total_token_count=20),
    )


@pytest.mark.parametrize(
    "count,expected",
    [
        (0, []),
        (1, [0]),
        (5, [0, 4]),
        (6, [0, 5]),
        (12, [0, 5, 10, 11]),
        (15, [0, 5, 10, 14]),
    ],
)
def test_sample_indices_include_final_exactly_once(count, expected):
    assert sampled_indices(count) == expected


def test_a14_keeps_frame_six_outside_the_15_frame_sample_set():
    # R-36/#354: a screen photograph on frame 6 was not checked. A-14 deliberately keeps
    # A-01's sampling rule until a 25-30-frame free-tier run is actually measured.
    indices = sampled_indices(15)
    assert indices == [0, 5, 10, 14]
    assert 6 not in indices


@pytest.mark.parametrize(
    "changes",
    [
        {"same_part": True},
        {"hands_occluding": "false"},
        {"hint": ""},
        {"hint": "line\nline"},
        {"hint": "a" * 241},
        {"extra": True},
    ],
)
def test_invalid_reply_is_unchecked_not_coerced(changes):
    result = parse_response(0, reply(**changes))
    assert result.status == "unchecked"
    assert result.reason == "invalid_reply"
    assert result.observation is None


def test_schema_requires_comparison_on_later_frames_and_records_real_metadata():
    result = parse_response(5, reply(5))
    assert result.status == "checked"
    assert result.model_version == "returned-model-version"
    assert result.token_usage == {"prompt_token_count": 10, "total_token_count": 20}
    assert parse_response(5, reply()).reason == "invalid_reply"


def test_empty_blocked_incomplete_and_malformed_replies():
    response = reply()
    response.candidates = []
    assert parse_response(0, response).reason == "empty_reply"
    response.prompt_feedback = SimpleNamespace(block_reason="SAFETY")
    assert parse_response(0, response).reason == "blocked_reply"
    response = reply()
    response.candidates[0].finish_reason = "MAX_TOKENS"
    assert parse_response(0, response).reason == "incomplete_reply"
    response = reply()
    response.text = ""
    assert parse_response(0, response).reason == "empty_reply"
    response.text = "not json"
    assert parse_response(0, response).reason == "invalid_reply"


def test_no_key_and_missing_result_are_explicit(tmp_path):
    supervisor = VlmSupervisor()
    try:
        supervisor.submit(tmp_path, 0)
        supervisor.submit(tmp_path, 1)  # not a sampled index
        assert not supervisor.result_path(tmp_path, 1).exists()
        report = supervisor.join(tmp_path, 3)
        assert [c["reason"] for c in report["checks"]] == [
            "missing_api_key",
            "missing_result",
        ]
    finally:
        supervisor.close()


def test_bounded_executor_dedup_and_timeout_cannot_be_overwritten(tmp_path):
    entered, release = threading.Event(), threading.Event()
    calls = []

    def blocked(frame, reference):
        calls.append((frame.name, reference))
        entered.set()
        assert release.wait(5)
        return reply()

    supervisor = VlmSupervisor(
        inspector=blocked, max_workers=1, max_pending=1, join_timeout_s=0.02
    )
    try:
        supervisor.submit(tmp_path, 0)
        assert entered.wait(1)
        supervisor.submit(tmp_path, 0)
        started = time.monotonic()
        supervisor.submit(tmp_path, 5)
        assert time.monotonic() - started < 0.5
        report = supervisor.join(tmp_path, 6)
        assert [c["reason"] for c in report["checks"]] == ["join_timeout", "queue_full"]
        release.set()
        supervisor._executor.shutdown(wait=True)
        assert (
            json.loads(supervisor.result_path(tmp_path, 0).read_text())["reason"]
            == "join_timeout"
        )
        assert len(calls) == 1
    finally:
        release.set()
        supervisor.close()


@pytest.mark.parametrize(
    "error,reason",
    [
        (TimeoutError("key=secret"), "api_timeout"),
        (RuntimeError("key=secret"), "api_error"),
        (GeminiBudgetRefused("secret"), "expo_budget_refused"),
        (FileNotFoundError("secret"), "frame_read_error"),
    ],
)
def test_worker_errors_are_recorded_without_exception_secrets(tmp_path, error, reason):
    def broken(frame, reference):
        raise error

    supervisor = VlmSupervisor(inspector=broken)
    try:
        supervisor.schedule_finish(tmp_path, 1)
        report = supervisor.join(tmp_path, 1)
        assert report["checks"][0]["reason"] == reason
        assert "secret" not in json.dumps(report)
    finally:
        supervisor.close()


def test_sdk_adapter_sends_reference_only_after_frame_zero_and_closes_client(
    tmp_path, monkeypatch
):
    from google import genai
    from google.genai import types

    frame = tmp_path / "frame.jpg"
    reference = tmp_path / "reference.jpg"
    frame.write_bytes(b"current")
    reference.write_bytes(b"reference")
    requests, clients = [], []

    class FakeClient:
        def __init__(self, **kwargs):
            clients.append(kwargs)
            self.models = SimpleNamespace(generate_content=self.generate)

        def generate(self, **kwargs):
            requests.append(kwargs)
            return reply()

        def __enter__(self):
            return self

        def __exit__(self, *args):
            clients[-1]["closed"] = True

    monkeypatch.setattr(genai, "Client", FakeClient)
    inspector = GeminiInspector("private-key", timeout_s=1.25)
    inspector(frame, None)
    inspector(frame, reference)
    assert requests[0]["model"] == MODEL
    assert len(requests[0]["contents"]) == 2
    assert len(requests[1]["contents"]) == 4
    assert requests[1]["contents"][1].inline_data.data == b"reference"
    assert requests[1]["contents"][3].inline_data.data == b"current"

    frame_zero_instruction = requests[0]["config"].system_instruction
    orbit_instruction = requests[1]["config"].system_instruction
    assert "reference frame 0 itself" in frame_zero_instruction
    assert "there is no earlier reference image" in frame_zero_instruction
    assert (
        "Never ask the supplier to provide or compare against reference frame 0"
        in frame_zero_instruction
    )
    assert "lighting, hands, screen-photo status" in frame_zero_instruction
    assert (
        "intentionally moves the camera around a stationary physical part"
        in orbit_instruction
    )
    assert (
        "viewpoint and apparent image orientation are expected to change"
        in orbit_instruction
    )
    assert (
        "camera orbit alone must not be reported as a change to the part"
        in orbit_instruction
    )
    for client in clients:
        assert client["api_key"] == "private-key"
        assert client["vertexai"] is False
        assert client["http_options"].timeout == 1250
        assert client["http_options"].retry_options.attempts == 1
        assert client["closed"]
    # Parse a real SDK object too, not just a duck-typed fake response.
    sdk_reply = types.GenerateContentResponse(
        candidates=[
            types.Candidate(
                finish_reason="STOP",
                content=types.Content(parts=[types.Part.from_text(text=reply().text)]),
            )
        ],
        model_version=MODEL,
        usage_metadata=types.GenerateContentResponseUsageMetadata(
            prompt_token_count=10, total_token_count=20
        ),
    )
    assert parse_response(0, sdk_reply).status == "checked"


def test_join_timeout_is_one_deadline_and_sessions_do_not_mix(tmp_path):
    release = threading.Event()

    def blocked(frame, reference):
        assert release.wait(5)
        return reply()

    first, second = tmp_path / "first", tmp_path / "second"
    supervisor = VlmSupervisor(
        inspector=blocked, max_workers=2, max_pending=4, join_timeout_s=0.03
    )
    try:
        supervisor.schedule_finish(first, 11)
        supervisor.submit(second, 0)
        started = time.monotonic()
        report = supervisor.join(first, 11)
        assert time.monotonic() - started < 0.3
        assert len(report["checks"]) == 3
        assert all(c["reason"] == "join_timeout" for c in report["checks"])
        assert not (second / "vlm_checks.json").exists()
    finally:
        release.set()
        supervisor.close()


def test_restart_preserves_existing_evidence_and_corrupt_result_is_explicit(tmp_path):
    supervisor = VlmSupervisor()
    supervisor.schedule_finish(tmp_path, 3)
    supervisor.close()
    path = supervisor.result_path(tmp_path, 0)
    original = path.read_text()
    supervisor = VlmSupervisor()
    try:
        supervisor.schedule_finish(tmp_path, 3)
        assert path.read_text() == original
        path.write_text("{broken")
        report = supervisor.join(tmp_path, 3)
        assert report["checks"][0]["reason"] == "invalid_result_file"
        assert json.loads(path.read_text()) == report["checks"][0]
    finally:
        supervisor.close()


def test_shutdown_cancels_queued_work_and_records_closed_submissions(tmp_path):
    release, entered = threading.Event(), threading.Event()

    def blocked(frame, reference):
        entered.set()
        assert release.wait(5)
        return reply()

    supervisor = VlmSupervisor(inspector=blocked, max_workers=1, max_pending=2)
    try:
        supervisor.submit(tmp_path, 0)
        assert entered.wait(1)
        supervisor.submit(tmp_path, 5)
        supervisor.close()
        supervisor.submit(tmp_path, 10)
        for index in (5, 10):
            assert (
                json.loads(supervisor.result_path(tmp_path, index).read_text())[
                    "reason"
                ]
                == "supervisor_closed"
            )
    finally:
        release.set()
        supervisor.close()


# A-11: the upload response carries the newest *checked* result, read from disk only.


def write_result(session_dir, check):
    atomic_json(
        VlmSupervisor.result_path(session_dir, check.frame_index), check.model_dump()
    )


def test_latest_checked_is_none_before_any_result(tmp_path):
    assert latest_checked(tmp_path) is None  # no vlm/ folder yet


def test_latest_checked_skips_newer_unchecked_results(tmp_path):
    write_result(tmp_path, parse_response(0, reply(0)))
    write_result(tmp_path, parse_response(5, reply(5, hint="Move left.")))
    write_result(tmp_path, unchecked(10, "api_error"))  # newest, but not a check

    result = latest_checked(tmp_path)

    assert result.frame_index == 5
    assert result.observation.hint == "Move left."


def test_latest_checked_orders_by_index_not_file_name(tmp_path):
    # 4-digit padding stops sorting by name once an index reaches 10000.
    write_result(tmp_path, parse_response(9995, reply(9995, hint="Earlier.")))
    write_result(tmp_path, parse_response(10000, reply(10000, hint="Later.")))

    assert latest_checked(tmp_path).frame_index == 10000


def test_latest_checked_ignores_corrupt_mismatched_and_temporary_files(tmp_path):
    write_result(tmp_path, parse_response(0, reply(0)))
    vlm_dir = tmp_path / "vlm"
    (vlm_dir / "frame_0015.json").write_text("{not json", encoding="utf-8")
    mismatched = parse_response(20, reply(20)).model_dump()
    (vlm_dir / "frame_0025.json").write_text(json.dumps(mismatched), encoding="utf-8")
    (vlm_dir / ".frame_0030.json.abc123.tmp").write_text("{}", encoding="utf-8")

    assert latest_checked(tmp_path).frame_index == 0


def test_supervisor_latest_checked_serves_its_newest_published_check(tmp_path):
    # A-11's upload path asks the supervisor, which caches what it has itself published.
    session_dir = tmp_path.resolve()
    supervisor = VlmSupervisor()
    try:
        # Out of order, as two checks can finish: the cache keeps the higher index.
        for check in (
            parse_response(5, reply(5, hint="Move left.")),
            parse_response(0, reply(0)),
            unchecked(10, "api_error"),  # newest, but not a check
        ):
            supervisor._publish(
                VlmSupervisor.result_path(session_dir, check.frame_index), check
            )
        for path in (session_dir / "vlm").iterdir():
            path.unlink()  # gone from disk, so a hit can only come from the cache

        result = supervisor.latest_checked(session_dir)
    finally:
        supervisor.close()

    assert result.frame_index == 5
    assert result.observation.hint == "Move left."


def test_supervisor_latest_checked_falls_back_to_disk_before_it_publishes(tmp_path):
    # A fresh supervisor (a restart) has nothing cached yet, so it reads what is on disk.
    write_result(tmp_path, parse_response(0, reply(0)))
    write_result(tmp_path, parse_response(5, reply(5, hint="From before the restart.")))
    supervisor = VlmSupervisor()
    try:
        result = supervisor.latest_checked(tmp_path)
    finally:
        supervisor.close()

    assert result.frame_index == 5
    assert result.observation.hint == "From before the restart."
