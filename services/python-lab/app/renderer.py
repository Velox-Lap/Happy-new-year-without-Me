"""Realtime adapter for the original VELOX multilingual Pygame heart."""
from __future__ import annotations

import os
from io import BytesIO
import math
from threading import Lock

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")
os.environ.setdefault("SDL_AUDIODRIVER", "dummy")
os.environ.setdefault("PYGAME_HIDE_SUPPORT_PROMPT", "1")

import pygame
from PIL import Image

from .heart_engine import Painter
from .kor_guller_engine import Painter as KorGullerPainter

WIDTH = 540
HEIGHT = 960
KOR_GULLER_WIDTH = 360
KOR_GULLER_HEIGHT = 640
_painter: Painter | None = None
_kor_guller_painter: KorGullerPainter | None = None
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



def _get_kor_guller_painter() -> KorGullerPainter:
    """Create the adapted Kor Güller renderer once for the process."""
    global _kor_guller_painter
    if _kor_guller_painter is None:
        if not pygame.get_init():
            pygame.init()
        if pygame.display.get_surface() is None:
            pygame.display.set_mode((1, 1), pygame.HIDDEN)
        _kor_guller_painter = KorGullerPainter(KOR_GULLER_WIDTH, KOR_GULLER_HEIGHT)
    return _kor_guller_painter


def render_kor_guller_frame(elapsed_seconds: float = 0.0, speed: float = 1.0) -> bytes:
    """Render one time-based Kor Güller ASCII bouquet frame as browser-ready JPEG."""
    if not isinstance(elapsed_seconds, (int, float)) or not math.isfinite(float(elapsed_seconds)):
        raise ValueError("elapsed_seconds must be finite")
    if not isinstance(speed, (int, float)) or not math.isfinite(float(speed)):
        raise ValueError("speed must be finite")
    safe_speed = max(0.1, min(float(speed), 2.0))
    with _RENDER_LOCK:
        painter = _get_kor_guller_painter()
        surface = painter.draw(max(0.0, float(elapsed_seconds)) * safe_speed)
        if surface.get_size() != (WIDTH, HEIGHT):
            surface = pygame.transform.smoothscale(surface, (WIDTH, HEIGHT))
        raw = pygame.image.tostring(surface, "RGB")
        image = Image.frombytes("RGB", surface.get_size(), raw)
        output = BytesIO()
        image.save(output, format="JPEG", quality=82, optimize=True)
        return output.getvalue()
