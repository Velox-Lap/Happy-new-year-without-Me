"""Realtime Python Lab API for NEW YEAR.EXE 2027.

Only the built-in heart renderer is exposed. Arbitrary source execution,
shell commands, filesystem access and package installation are intentionally
not available through this public service.
"""
from __future__ import annotations

import asyncio
import os
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from .renderer import render_heart_frame

DEFAULT_ORIGINS = {
    "https://new-year-exe-2027.vercel.app",
    "https://new-year-exe-2027-velox19.vercel.app",
    "https://new-year-exe-2027-git-main-velox19.vercel.app",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
}
configured_origins = {
    item.strip() for item in os.getenv("ALLOWED_ORIGINS", "").split(",") if item.strip()
}
ALLOWED_ORIGINS = DEFAULT_ORIGINS | configured_origins
MAX_CONNECTIONS = 2
active_connections = 0


@asynccontextmanager
async def lifespan(_: FastAPI):
    yield


app = FastAPI(
    title="NEW YEAR.EXE Python Lab",
    version="1.0.0",
    docs_url=None,
    redoc_url=None,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=sorted(ALLOWED_ORIGINS),
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "new-year-exe-python-lab", "renderer": "numpy-pillow-heart"}


@app.get("/api/info")
async def info():
    return {
        "runtime": "Python 3.11",
        "renderer": "NumPy + Pillow",
        "mode": "realtime-websocket",
        "arbitrary_code_execution": False,
        "max_connections": MAX_CONNECTIONS,
    }


@app.websocket("/ws/heart")
async def heart_stream(websocket: WebSocket):
    global active_connections

    origin = websocket.headers.get("origin")
    if not origin or origin not in ALLOWED_ORIGINS:
        await websocket.close(code=1008, reason="Origin not allowed")
        return

    if active_connections >= MAX_CONNECTIONS:
        await websocket.close(code=1013, reason="Python Lab is busy. Try again shortly.")
        return

    active_connections += 1
    await websocket.accept()
    try:
        # Parameters are bounded server-side. The client cannot send Python code.
        try:
            speed = float(websocket.query_params.get("speed", "0.8"))
        except ValueError:
            speed = 0.8
        speed = max(0.1, min(speed, 2.0))
        fps = 10
        frame = 0
        angle = 0.0
        interval = 1.0 / fps
        next_frame = time.perf_counter()

        while True:
            started = time.perf_counter()
            jpeg = render_heart_frame(angle, frame)
            await websocket.send_bytes(jpeg)
            frame += 1
            angle = (angle + 0.035 * speed) % (2 * 3.141592653589793)
            next_frame += interval
            await asyncio.sleep(max(0.0, next_frame - time.perf_counter()))
            # Avoid accumulating a timing backlog if a frame takes too long.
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
        active_connections = max(0, active_connections - 1)
