"""C-21: ingress checks occur before the service sees the request."""

from dataclasses import replace

from fastapi import FastAPI, Request
from fastapi.testclient import TestClient

from recon import expo_limits
from recon.expo_gateway import ExpoGateway
from recon.expo_limits import ExpoLedger, ExpoLimits


def test_ingress_revocation_scope_and_limits(tmp_path, monkeypatch):
    monkeypatch.setattr(expo_limits.time, "time", lambda: 1000)
    limits = ExpoLimits(900, 1200, 100, 6, 3, 3, 100, 200, 300)
    limits = replace(limits, requests_per_second=20)
    ledger = ExpoLedger.initialize(tmp_path / "window.sqlite", limits)
    token = tmp_path / "token"
    token.write_text("a" * 32)
    app = FastAPI()
    calls = []

    @app.post("/v1/sessions")
    async def create(request: Request):
        calls.append(await request.body())
        return {"accepted": True}

    app.add_middleware(ExpoGateway, ledger=ledger, token_path=token)
    headers = {"Authorization": "Bearer " + "a" * 32}
    with TestClient(app) as client:
        assert client.post("/v1/sessions").status_code == 401
        assert client.post("/v1/orders", headers=headers).status_code == 403
        assert (
            client.get(
                "/v1/sessions/sess_000000000000/model.glb", headers=headers
            ).status_code
            == 403
        )
        assert (
            client.post(
                "/v1/sessions", headers=headers, content=b"x" * 4097
            ).status_code
            == 413
        )
        assert not calls
        assert (
            client.post("/v1/sessions", headers=headers, content=b"{}").status_code
            == 200
        )
        assert calls == [b"{}"]
        token.unlink()
        assert client.post("/v1/sessions", headers=headers).status_code == 401
        token.write_text("a" * 32)
        monkeypatch.setattr(expo_limits.time, "time", lambda: 1200)
        assert client.post("/v1/sessions", headers=headers).status_code == 429
        assert calls == [b"{}"]


def test_request_budget_and_issued_scope_survive_restart(tmp_path, monkeypatch):
    monkeypatch.setattr(expo_limits.time, "time", lambda: 1000)
    limits = ExpoLimits(
        900,
        1200,
        100,
        6,
        3,
        3,
        10,
        20,
        30,
        requests_per_window=3,
        requests_per_second=1,
    )
    path = tmp_path / "window.sqlite"
    ledger = ExpoLedger.initialize(path, limits)
    assert ledger.reserve_request() is None
    assert ledger.reserve_request() == "expo_limit"
    assert ledger.reserve_session("one", known_order=True) is None
    assert ledger.release_drained("one")
    ledger = ExpoLedger(path, limits)
    assert ledger.issued_session("one")
    assert not ledger.issued_session("other")
    monkeypatch.setattr(expo_limits.time, "time", lambda: 1001)
    assert ledger.reserve_request() is None
    monkeypatch.setattr(expo_limits.time, "time", lambda: 1002)
    assert ledger.reserve_request() == "expo_limit"
