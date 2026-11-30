"""C-21 HTTP admission before FastAPI parses or spools a request body."""

from __future__ import annotations

import asyncio
import re
import secrets
from pathlib import Path

from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Receive, Scope, Send

from recon.expo_limits import ExpoLedger

_SESSION_ROUTE = re.compile(
    r"/v1/sessions/(sess_[0-9a-f]{12})/"
    r"(frames|finish|agent-message|reconstruction|verdict|model[.]glb)"
)
_TOKEN = re.compile(rb"[A-Za-z0-9_-]{32,128}")


class ExpoGateway:
    """Only expose the supplier flow; never trust the browser to enforce limits."""

    def __init__(self, app: ASGIApp, ledger: ExpoLedger, token_path: Path):
        self.app = app
        self.ledger = ledger
        self.token_path = token_path
        self.inflight = 0

    def _authorized(self, headers: list[tuple[bytes, bytes]]) -> bool:
        # Re-read for every request. Removing the file revokes cached Pages tokens;
        # atomic replacement permits rotation without a service restart.
        try:
            with self.token_path.open("rb") as token_file:
                token = token_file.read(130).strip()
        except OSError:
            return False
        supplied = [value for key, value in headers if key == b"authorization"]
        return bool(
            _TOKEN.fullmatch(token)
            and len(supplied) == 1
            and secrets.compare_digest(supplied[0], b"Bearer " + token)
        )

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def refuse(status: int, code: str, message: str) -> None:
            await JSONResponse({"code": code, "message": message}, status_code=status)(
                scope, receive, send
            )

        path, method = scope["path"], scope["method"]
        match = _SESSION_ROUTE.fullmatch(path)
        create = method == "POST" and path == "/v1/sessions"
        suffix = match[2] if match else None
        allowed = create or (
            match is not None
            and method == ("POST" if suffix in ("frames", "finish") else "GET")
        )
        if not allowed:
            await refuse(403, "expo_access_denied", "This demo route is private.")
            return
        headers = scope["headers"]
        if not self._authorized(headers):
            await refuse(401, "expo_access_denied", "Demo access is not authorized.")
            return
        # All authorized attempts, including malformed and repeated requests, count.
        rejection = self.ledger.reserve_request()
        if rejection:
            message = (
                "Demo request rate temporarily exceeded."
                if rejection == "expo_busy"
                else "Demo window or request budget exhausted."
            )
            await refuse(429, rejection, message)
            return
        if match and not self.ledger.issued_session(match[1]):
            await refuse(
                403, "expo_access_denied", "Session is outside this demo window."
            )
            return
        if any(key == b"range" for key, _ in headers):
            await refuse(403, "expo_access_denied", "Partial downloads are disabled.")
            return
        # Bounded process-local concurrency (one service worker). The TLS proxy
        # must independently bound unauthenticated connections and requests.
        if self.inflight >= 4:
            await refuse(429, "expo_busy", "Demo service is busy.")
            return
        self.inflight += 1
        try:
            cap = 4096 if create else 0
            if suffix == "frames":
                cap = self.ledger.limits.bytes_per_frame + 16_384

            async def read_body() -> bytearray | None:
                body = bytearray()
                while True:
                    message = await receive()
                    if message["type"] != "http.request":
                        return None
                    chunk = message.get("body", b"")
                    if len(body) + len(chunk) > cap:
                        return None
                    body.extend(chunk)
                    if not message.get("more_body", False):
                        return body

            try:
                body = await asyncio.wait_for(read_body(), timeout=15)
            except TimeoutError:
                body = None
            if body is None:
                await refuse(
                    413, "expo_limit", "Request exceeds demo size or time limit."
                )
                return
            if not self._authorized(headers):
                await refuse(401, "expo_access_denied", "Demo access was revoked.")
                return
            # Verify expiry again after reading a potentially slow request.
            if not self.ledger.window_open():
                await refuse(429, "expo_window_closed", "Demo window is closed.")
                return

            delivered = False

            async def replay():
                nonlocal delivered
                if not delivered:
                    delivered = True
                    return {
                        "type": "http.request",
                        "body": bytes(body),
                        "more_body": False,
                    }
                return await receive()

            await self.app(scope, replay, send)
        finally:
            self.inflight -= 1
