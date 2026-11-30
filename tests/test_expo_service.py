"""C-21 opt-in HTTP admission; the normal service remains unchanged."""

import json
from dataclasses import replace
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from recon import expo_limits, service
from recon.expo_limits import ExpoLedger, ExpoLimits
from recon.service import create_app


@pytest.fixture
def expo(tmp_path, monkeypatch):
    monkeypatch.setattr(expo_limits.time, "time", lambda: 1000)
    monkeypatch.setenv("GEMINI_API_KEY", "must-not-be-used")
    limits = ExpoLimits(900, 1200, 100, 10, 3, 3, 100, 300, 600)
    ledger = ExpoLedger.initialize(tmp_path / "window.sqlite", limits)
    calls = []

    def pipeline(frames: Path, artifacts: Path):
        calls.append(frames)
        artifacts.mkdir(parents=True, exist_ok=True)
        path = artifacts / "model.glb"
        path.write_bytes(b"test model")
        return {"glb_path": path}

    def app():
        return create_app(
            data_dir=tmp_path / "sessions",
            orders_dir=tmp_path / "orders",
            known_order_codes={"PO-TEST"},
            pipeline_runner=pipeline,
            expo_ledger=ExpoLedger(ledger.path, limits),
        )

    return app, calls


def start(client, order="PO-TEST"):
    return client.post("/v1/sessions", json={"order_code": order})


def upload(client, sid, frame=b"photo"):
    return client.post(
        f"/v1/sessions/{sid}/frames",
        files={
            "frame": ("frame.jpg", frame, "image/jpeg"),
            "gyro": ("gyro.json", b'{"alpha":1,"beta":2,"gamma":3}'),
        },
    )


def test_expo_http_limits_and_manual_finish(expo):
    app, calls = expo
    with TestClient(app()) as client:
        assert start(client, "unknown").json()["code"] == "order_code_unknown"
        created = start(client)
        assert created.status_code == 201
        sid = created.json()["session_id"]
        assert start(client).json()["code"] == "expo_busy"
        assert upload(client, sid, b"x" * 101).json()["code"] == "expo_limit"
        assert client.post(f"/v1/sessions/{sid}/finish").status_code == 409
        for index in range(3):
            accepted = upload(client, sid)
            assert accepted.status_code == 202
            assert accepted.json()["frame_index"] == index
        assert upload(client, sid).json()["code"] == "expo_limit"
        message = client.get(f"/v1/sessions/{sid}/agent-message").json()
        assert "manual mode" in message["message"]
        assert not message["finished"]
        assert not calls
        assert client.post(f"/v1/sessions/{sid}/finish").status_code == 202
        assert len(calls) == 1
        retry = client.post(f"/v1/sessions/{sid}/finish")
        assert retry.status_code == 409
        assert retry.json()["code"] == "session_already_finished"
        assert len(calls) == 1
        assert start(client).status_code == 201
        retry = client.post(f"/v1/sessions/{sid}/finish")
        assert retry.status_code == 409
        assert retry.json()["code"] == "session_already_finished"
        assert len(calls) == 1
        assert (
            client.get(f"/v1/sessions/{sid}/reconstruction").json()["status"]
            == "complete"
        )


def test_expired_capture_can_be_replaced_but_not_reused(expo, monkeypatch):
    app, _ = expo
    with TestClient(app()) as client:
        sid = start(client).json()["session_id"]
        monkeypatch.setattr(expo_limits.time, "time", lambda: 1100)
        assert upload(client, sid).json()["code"] == "expo_session_inactive"
        assert start(client).status_code == 201
        assert upload(client, sid).json()["code"] == "expo_session_inactive"


def test_restart_with_occupied_reservation_fails_closed(expo):
    app, _ = expo
    with TestClient(app()) as client:
        sid = start(client).json()["session_id"]
    with TestClient(app()) as restarted:
        assert start(restarted).json()["code"] == "expo_busy"
        assert upload(restarted, sid).json()["code"] == "expo_session_inactive"


def test_partial_expo_configuration_refuses_start(tmp_path, monkeypatch):
    monkeypatch.setenv("PROOFSHAPE_EXPO_LIMITS_FILE", str(tmp_path / "missing"))
    monkeypatch.delenv("PROOFSHAPE_EXPO_LEDGER", raising=False)
    with pytest.raises(ValueError, match="both limits"):
        create_app(data_dir=tmp_path / "sessions", orders_dir=tmp_path / "orders")


def test_public_expo_requires_both_gemini_lanes(tmp_path, expo):
    limits = ExpoLimits(900, 1200, 100, 10, 3, 3, 100, 300, 600)
    ledger = ExpoLedger.initialize(tmp_path / "public.sqlite", limits)
    with pytest.raises(ValueError, match="Public expo requires Gemini"):
        create_app(
            data_dir=tmp_path / "public-sessions",
            orders_dir=tmp_path / "public-orders",
            expo_ledger=ledger,
            expo_token_path=tmp_path / "token",
        )


@pytest.mark.parametrize("automatic", [False, True])
def test_public_expo_guidance_and_vlm_are_metered(tmp_path, monkeypatch, automatic):
    monkeypatch.setattr(expo_limits.time, "time", lambda: 1000)
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    base = ExpoLimits(900, 1200, 100, 10, 3, 3, 100, 300, 600)
    limits = replace(
        base,
        gemini_agent_calls_per_session=8,
        gemini_agent_calls_per_window=16,
        gemini_agent_tokens_per_session=2_000_000,
        gemini_agent_tokens_per_window=3_000_000,
        gemini_vlm_calls_per_session=3,
        gemini_vlm_calls_per_window=6,
        gemini_vlm_tokens_per_session=3_000_000,
        gemini_vlm_tokens_per_window=4_000_000,
    )
    ledger = ExpoLedger.initialize(tmp_path / "window.sqlite", limits)
    calls = {"agent": 0, "vlm": 0, "recon": 0}
    usage = SimpleNamespace(
        prompt_token_count=20,
        candidates_token_count=10,
        total_token_count=30,
    )

    def agent(_state):
        calls["agent"] += 1
        if automatic and calls["agent"] == 3:
            text = '{"tool":"finish_session","message":"Gemini finish"}'
        else:
            text = '{"done":true,"message":"Gemini guidance"}'
        return SimpleNamespace(text=text, usage_metadata=usage)

    def inspector(frame, reference):
        calls["vlm"] += 1
        return SimpleNamespace(
            text=json.dumps(
                {
                    "same_part": None if reference is None else True,
                    "hands_occluding": False,
                    "screen_photo": False,
                    "lighting_adequate": True,
                    "hint": "Gemini VLM",
                }
            ),
            usage_metadata=usage,
            model_version="gemini-3.5-flash-lite-test",
            candidates=[SimpleNamespace(finish_reason="STOP")],
            prompt_feedback=None,
        )

    def pipeline(_frames, artifacts):
        calls["recon"] += 1
        artifacts.mkdir(parents=True, exist_ok=True)
        path = artifacts / "model.glb"
        path.write_bytes(b"test model")
        return {"glb_path": path}

    monkeypatch.setattr("recon.agent_model.GeminiAgentCaller", lambda _key: agent)
    monkeypatch.setattr(service, "GeminiInspector", lambda _key: inspector)
    # The deterministic coverage rule has its own tests; this isolates the
    # actual service/ledger transition for an eligible automatic Finish.
    if automatic:
        monkeypatch.setattr(
            "recon.agent_loop._automatic_finish_allowed", lambda *_args: True
        )
    token_path = tmp_path / "token"
    token = "a" * 64
    token_path.write_text(token, encoding="utf-8")
    app = create_app(
        data_dir=tmp_path / "sessions",
        orders_dir=tmp_path / "orders",
        known_order_codes={"PO-TEST"},
        pipeline_runner=pipeline,
        expo_ledger=ledger,
        expo_token_path=token_path,
    )
    with TestClient(app, headers={"Authorization": f"Bearer {token}"}) as client:
        sid = start(client).json()["session_id"]
        for _ in range(3):
            assert upload(client, sid).status_code == 202
        message = client.get(f"/v1/sessions/{sid}/agent-message").json()
        assert message["message"] == (
            "Gemini finish" if automatic else "Gemini guidance"
        )
        assert message["fallback_reason"] is None
        assert message["finished"] is automatic
        if not automatic:
            assert client.post(f"/v1/sessions/{sid}/finish").status_code == 202
        assert calls == {"agent": 3, "vlm": 2, "recon": 1}
        retry = client.post(f"/v1/sessions/{sid}/finish")
        assert retry.json()["code"] == "session_already_finished"
        assert calls["recon"] == 1
        report = tmp_path / "sessions" / sid / "vlm_checks.json"
        checks = json.loads(report.read_text(encoding="utf-8"))["checks"]
        assert len(checks) == 2
        assert all(check["status"] == "checked" for check in checks), checks
        assert all(
            check["model_version"] == "gemini-3.5-flash-lite-test" for check in checks
        )
