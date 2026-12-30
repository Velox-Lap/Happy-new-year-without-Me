"""Realtime adapter for the original VELOX multilingual Pygame heart."""
from __future__ import annotations

import os
from io import BytesIO
from threading import Lock

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")
os.environ.setdefault("SDL_AUDIODRIVER", "dummy")
os.environ.setdefault("PYGAME_HIDE_SUPPORT_PROMPT", "1")

import pygame
from PIL import Image

from .heart_engine import Painter

WIDTH = 540
HEIGHT = 960
_painter: Painter | None = None
_RENDER_LOCK = Lock()


def _get_painter() -> Painter:
    global _painter
    if _painter is None:
        pygame.init()
        pygame.display.set_mode((1, 1), pygame.HIDDEN)
        _painter = Painter(WIDTH, HEIGHT)
    return _painter


def render_heart_frame(angle: float, frame: int = 0) -> bytes:
    """Render the original multilingual heart at a continuously changing yaw."""
    with _RENDER_LOCK:
        painter = _get_painter()
        painter.yaw = float(angle)
        surface = painter.draw()
        raw = pygame.image.tostring(surface, "RGB")
        image = Image.frombytes("RGB", surface.get_size(), raw)
        output = BytesIO()
        image.save(output, format="JPEG", quality=82, optimize=True)
        return output.getvalue()
