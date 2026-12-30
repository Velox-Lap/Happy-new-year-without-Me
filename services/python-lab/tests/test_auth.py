from pathlib import Path
import asyncio
import sys
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest
from fastapi import WebSocketDisconnect
from app import main as main_module
from app.main import _issue_token, _receive_heartbeats, _valid_token


def test_signed_session_token_round_trip(monkeypatch):
    monkeypatch.setenv("PYTHON_LAB_SIGNING_SECRET", "test-signing-secret-" * 3)
    token = _issue_token()
    assert _valid_token(token)


def test_invalid_session_token_is_rejected(monkeypatch):
    monkeypatch.setenv("PYTHON_LAB_SIGNING_SECRET", "test-signing-secret-" * 3)
    assert not _valid_token("not-a-valid-token")


def test_session_token_rejects_tampered_signature(monkeypatch):
    monkeypatch.setenv("PYTHON_LAB_SIGNING_SECRET", "test-signing-secret-" * 3)
    token = _issue_token()
    payload, signature = token.split(".", 1)
    replacement = "A" if signature[0] != "A" else "B"
    assert not _valid_token(f"{payload}.{replacement}{signature[1:]}")


def test_session_token_expires_at_ttl_boundary(monkeypatch):
    monkeypatch.setenv("PYTHON_LAB_SIGNING_SECRET", "test-signing-secret-" * 3)
    clock = {"now": 1_000}
    monkeypatch.setattr(main_module, "time", SimpleNamespace(time=lambda: clock["now"]))
    token = _issue_token()

    clock["now"] += main_module.SESSION_TTL_SECONDS
    assert not _valid_token(token)


def test_login_rate_limit_expires_after_15_minutes(monkeypatch):
    clock = {"now": 1_000}
    monkeypatch.setattr(main_module, "time", SimpleNamespace(time=lambda: clock["now"]))
    attempts = {}
    monkeypatch.setattr(main_module, "login_attempts", attempts)
    ip = "198.51.100.25"
    attempts[ip] = [clock["now"]] * 5

    assert main_module._login_rate_limited(ip)
    clock["now"] += 901
    assert not main_module._login_rate_limited(ip)


def test_websocket_heartbeat_accepts_ping_then_disconnects():
    class FakeWebSocket:
        def __init__(self):
            self.messages = ["ping"]
            self.closed = None

        async def receive_text(self):
            if self.messages:
                return self.messages.pop(0)
            raise WebSocketDisconnect(code=1000)

        async def close(self, code, reason):
            self.closed = (code, reason)

    websocket = FakeWebSocket()
    with pytest.raises(WebSocketDisconnect):
        asyncio.run(_receive_heartbeats(websocket))
    assert websocket.closed is None


def test_websocket_heartbeat_rejects_unexpected_message():
    class FakeWebSocket:
        def __init__(self):
            self.closed = None

        async def receive_text(self):
            return "not-a-ping"

        async def close(self, code, reason):
            self.closed = (code, reason)

    websocket = FakeWebSocket()
    asyncio.run(_receive_heartbeats(websocket))
    assert websocket.closed == (1008, "Unexpected client message")


def test_websocket_heartbeat_times_out(monkeypatch):
    monkeypatch.setattr(main_module, "HEARTBEAT_TIMEOUT_SECONDS", 0.01)

    class FakeWebSocket:
        def __init__(self):
            self.closed = None

        async def receive_text(self):
            await asyncio.sleep(0.1)
            return "ping"

        async def close(self, code, reason):
            self.closed = (code, reason)

    websocket = FakeWebSocket()
    asyncio.run(_receive_heartbeats(websocket))
    assert websocket.closed == (1001, "Heartbeat timeout")


def test_websocket_rejects_session_when_connection_limit_is_reached(monkeypatch):
    origin = "https://python-lab.example"
    monkeypatch.setenv("PYTHON_LAB_SIGNING_SECRET", "test-signing-secret-" * 3)
    monkeypatch.setattr(main_module, "ALLOWED_ORIGINS", {origin})
    monkeypatch.setattr(main_module, "active_connections", main_module.MAX_CONNECTIONS)
    token = _issue_token()

    class FakeWebSocket:
        headers = {
            "origin": origin,
            "sec-websocket-protocol": f"python-lab.v1, py-lab.{token}",
        }

        def __init__(self):
            self.closed = None

        async def close(self, code, reason):
            self.closed = (code, reason)

    websocket = FakeWebSocket()
    asyncio.run(main_module.heart_stream(websocket))

    assert websocket.closed == (
        1013,
        "Private Lab is busy. Try again shortly.",
    )
    assert main_module.active_connections == main_module.MAX_CONNECTIONS


def test_websocket_rejects_unlisted_origin_before_allocating_connection(monkeypatch):
    allowed_origin = "https://python-lab.example"
    blocked_origin = "https://blocked.example"
    monkeypatch.setenv("PYTHON_LAB_SIGNING_SECRET", "test-signing-secret-" * 3)
    monkeypatch.setattr(main_module, "ALLOWED_ORIGINS", {allowed_origin})
    monkeypatch.setattr(main_module, "active_connections", 0)
    token = _issue_token()

    class FakeWebSocket:
        headers = {
            "origin": blocked_origin,
            "sec-websocket-protocol": f"python-lab.v1, py-lab.{token}",
        }

        def __init__(self):
            self.closed = None

        async def close(self, code, reason):
            self.closed = (code, reason)

    websocket = FakeWebSocket()
    asyncio.run(main_module.heart_stream(websocket))

    assert websocket.closed == (
        1008,
        "Private Lab authentication required",
    )
    assert main_module.active_connections == 0
