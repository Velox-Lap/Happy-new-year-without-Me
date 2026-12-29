from pathlib import Path
import asyncio
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest
from fastapi import WebSocketDisconnect
from app.main import _issue_token, _receive_heartbeats, _valid_token


def test_signed_session_token_round_trip(monkeypatch):
    monkeypatch.setenv("PYTHON_LAB_SIGNING_SECRET", "test-signing-secret-" * 3)
    token = _issue_token()
    assert _valid_token(token)


def test_invalid_session_token_is_rejected(monkeypatch):
    monkeypatch.setenv("PYTHON_LAB_SIGNING_SECRET", "test-signing-secret-" * 3)
    assert not _valid_token("not-a-valid-token")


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
