"""Private realtime Python Lab API for NEW YEAR.EXE 2027."""
from __future__ import annotations

import asyncio
import base64
import hashlib
import hmac
import json
import math
import os
import time
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .renderer import render_heart_frame, render_kor_guller_frame
from .sandbox import run_python

SESSION_TTL_SECONDS = 12 * 60 * 60
MAX_CONNECTIONS = 2
MAX_STREAM_SECONDS = 30 * 60
HEARTBEAT_TIMEOUT_SECONDS = 90
active_connections = 0
login_attempts: dict[str, list[float]] = {}
RENDER_EXECUTOR = ThreadPoolExecutor(max_workers=1, thread_name_prefix="python-lab-render")

DEFAULT_LOCAL_ORIGINS = {
    "http://localhost:8000",
    "http://127.0.0.1:8000",
}
ALLOWED_ORIGINS = {
    item.strip()
    for item in os.getenv("ALLOWED_ORIGINS", ",".join(DEFAULT_LOCAL_ORIGINS)).split(",")
    if item.strip()
}


class SessionRequest(BaseModel):
    access_key: str = Field(min_length=16, max_length=256)


class CodeRequest(BaseModel):
    code: str = Field(min_length=1, max_length=5000)


@asynccontextmanager
async def lifespan(_: FastAPI):
    yield


app = FastAPI(
    title="NEW YEAR.EXE Private Python Lab",
    version="1.1.0",
    docs_url=None,
    redoc_url=None,
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=sorted(ALLOWED_ORIGINS),
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)


def _require_origin(origin: str | None) -> None:
    if not origin or origin not in ALLOWED_ORIGINS:
        raise HTTPException(status_code=403, detail="Origin not allowed")


def _signing_secret() -> bytes:
    secret = os.getenv("PYTHON_LAB_SIGNING_SECRET", "")
    if len(secret) < 32:
        raise HTTPException(status_code=503, detail="Private Lab signing secret is not configured")
    return secret.encode("utf-8")


def _b64encode(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).decode("ascii").rstrip("=")


def _b64decode(value: str) -> str:
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4)).decode("utf-8")


def _issue_token() -> str:
    now = int(time.time())
    payload = _b64encode(json.dumps(
        {"iat": now, "exp": now + SESSION_TTL_SECONDS},
        separators=(",", ":"),
    ).encode("utf-8"))
    signature = _b64encode(hmac.new(_signing_secret(), payload.encode("ascii"), hashlib.sha256).digest())
    return payload + "." + signature


def _valid_token(token: str) -> bool:
    try:
        payload, supplied_signature = token.split(".", 1)
        expected_signature = _b64encode(
            hmac.new(_signing_secret(), payload.encode("ascii"), hashlib.sha256).digest()
        )
        if not hmac.compare_digest(supplied_signature, expected_signature):
            return False
        data = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
        return isinstance(data.get("exp"), int) and int(time.time()) < data["exp"]
    except (ValueError, TypeError, KeyError, json.JSONDecodeError, HTTPException):
        return False


def _token_from_protocols(websocket: WebSocket) -> str | None:
    offered = websocket.headers.get("sec-websocket-protocol", "")
    for item in offered.split(","):
        protocol = item.strip()
        if protocol.startswith("py-lab."):
            return protocol[len("py-lab."):]
    return None


def _login_rate_limited(ip: str) -> bool:
    now = time.time()
    recent = [stamp for stamp in login_attempts.get(ip, []) if now - stamp < 900]
    login_attempts[ip] = recent
    return len(recent) >= 5


async def _receive_heartbeats(websocket: WebSocket) -> None:
    """Keep an active browser stream alive and reject unexpected client messages."""
    while True:
        try:
            message = await asyncio.wait_for(
                websocket.receive_text(),
                timeout=HEARTBEAT_TIMEOUT_SECONDS,
            )
        except asyncio.TimeoutError:
            await websocket.close(code=1001, reason="Heartbeat timeout")
            return

        if message != "ping":
            await websocket.close(code=1008, reason="Unexpected client message")
            return


@app.get("/health")
async def health():
    return {"status": "ok", "service": "new-year-exe-python-lab"}


@app.get("/api/info")
async def info():
    return {
        "runtime": "Python 3.11",
        "renderer": "Pygame + NumPy + Pillow",
        "available_scenes": ["heart", "kor-guller"],
        "mode": "private-realtime-websocket",
        "code_runner": "restricted-python-subset",
        "max_connections": MAX_CONNECTIONS,
        "session_ttl_seconds": SESSION_TTL_SECONDS,
        "heartbeat_timeout_seconds": HEARTBEAT_TIMEOUT_SECONDS,
    }


@app.post("/api/session")
async def create_session(payload: SessionRequest, request: Request):
    _require_origin(request.headers.get("origin"))
    ip = request.client.host if request.client else "unknown"
    if _login_rate_limited(ip):
        raise HTTPException(status_code=429, detail="Too many attempts. Try again in 15 minutes.")

    expected = os.getenv("PYTHON_LAB_ACCESS_KEY", "")
    if not expected:
        raise HTTPException(status_code=503, detail="Private Lab access key is not configured")

    if not hmac.compare_digest(payload.access_key, expected):
        login_attempts.setdefault(ip, []).append(time.time())
        raise HTTPException(status_code=401, detail="Access key is incorrect")

    login_attempts.pop(ip, None)
    return {
        "access_token": _issue_token(),
        "token_type": "Bearer",
        "expires_in": SESSION_TTL_SECONDS,
    }


@app.post("/api/run")
async def execute_code(payload: CodeRequest, request: Request):
    _require_origin(request.headers.get("origin"))
    header = request.headers.get("authorization", "")
    scheme, _, token = header.partition(" ")
    if scheme.lower() != "bearer" or not token or not _valid_token(token):
        raise HTTPException(status_code=401, detail="Private Lab session expired or invalid")

    try:
        result = await asyncio.to_thread(run_python, payload.code)
        return result
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.websocket("/ws/heart")
async def heart_stream(websocket: WebSocket):
    global active_connections

    origin = websocket.headers.get("origin")
    token = _token_from_protocols(websocket)
    if not origin or origin not in ALLOWED_ORIGINS or not token or not _valid_token(token):
        await websocket.close(code=1008, reason="Private Lab authentication required")
        return

    query_params = getattr(websocket, "query_params", {})
    scene = query_params.get("scene", "heart")
    if scene not in {"heart", "kor-guller"}:
        await websocket.close(code=1008, reason="Unknown render scene")
        return

    if active_connections >= MAX_CONNECTIONS:
        await websocket.close(code=1013, reason="Private Lab is busy. Try again shortly.")
        return

    active_connections += 1
    heartbeat_task: asyncio.Task | None = None
    try:
        await websocket.accept(subprotocol="python-lab.v1")
        heartbeat_task = asyncio.create_task(_receive_heartbeats(websocket))

        try:
            speed = float(websocket.query_params.get("speed", "0.8"))
        except ValueError:
            speed = 0.8
        speed = max(0.1, min(speed, 2.0))

        fps = 8 if scene == "heart" else 3
        frame = 0
        angle = 0.0
        interval = 1.0 / fps
        next_frame = time.perf_counter()
        connected_at = time.perf_counter()

        while time.perf_counter() - connected_at < MAX_STREAM_SECONDS:
            if heartbeat_task.done():
                await heartbeat_task
                break
            started = time.perf_counter()
            loop = asyncio.get_running_loop()
            if scene == "heart":
                jpeg = await loop.run_in_executor(RENDER_EXECUTOR, render_heart_frame, angle, frame)
                angle = (angle + 0.035 * speed) % math.tau
            else:
                elapsed = time.perf_counter() - connected_at
                jpeg = await loop.run_in_executor(
                    RENDER_EXECUTOR,
                    render_kor_guller_frame,
                    elapsed,
                    speed,
                )
            await websocket.send_bytes(jpeg)
            frame += 1
            next_frame += interval
            await asyncio.sleep(max(0.0, next_frame - time.perf_counter()))
            if time.perf_counter() - started > interval:
                next_frame = time.perf_counter()

    except WebSocketDisconnect:
        pass
    except Exception:
        try:
            await websocket.close(code=1011, reason="Renderer stopped unexpectedly")
        except Exception:
            pass
    finally:
        if heartbeat_task is not None:
            heartbeat_task.cancel()
            await asyncio.gather(heartbeat_task, return_exceptions=True)
        active_connections = max(0, active_connections - 1)
