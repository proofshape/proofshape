"""C-21 opt-in HTTP admission; the normal service remains unchanged."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from recon import expo_limits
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
