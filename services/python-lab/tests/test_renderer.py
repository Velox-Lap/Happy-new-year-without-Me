from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.renderer import HEIGHT, WIDTH, render_heart_frame


def test_renderer_returns_jpeg_frame():
    frame = render_heart_frame(0.4, 12)
    assert frame.startswith(b"\xff\xd8")
    assert len(frame) > 10_000
    assert WIDTH == 640
    assert HEIGHT == 480
