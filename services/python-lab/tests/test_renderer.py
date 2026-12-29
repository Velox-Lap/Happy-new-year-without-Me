from pathlib import Path
from io import BytesIO
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from PIL import Image
from app.renderer import HEIGHT, WIDTH, render_heart_frame


def test_original_heart_engine_returns_live_jpeg_frame():
    frame = render_heart_frame(0.4, 12)
    assert frame.startswith(b"\xff\xd8")
    assert len(frame) > 10_000
    with Image.open(BytesIO(frame)) as image:
        assert image.size == (WIDTH, HEIGHT)
    assert WIDTH == 540
    assert HEIGHT == 960
