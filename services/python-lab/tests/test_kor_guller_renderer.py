from io import BytesIO
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from PIL import Image

from app import renderer


def test_kor_guller_adapter_returns_browser_ready_jpeg(monkeypatch):
    # Keep CI smoke coverage inexpensive while exercising the real source engine.
    monkeypatch.setattr(renderer, "KOR_GULLER_WIDTH", 180)
    monkeypatch.setattr(renderer, "KOR_GULLER_HEIGHT", 320)
    monkeypatch.setattr(renderer, "_kor_guller_painter", None)

    frame = renderer.render_kor_guller_frame(1.25, 0.8)

    assert frame.startswith(b"\xff\xd8")
    assert len(frame) > 5_000
    with Image.open(BytesIO(frame)) as image:
        assert image.format == "JPEG"
        assert image.size == (renderer.WIDTH, renderer.HEIGHT)


def test_kor_guller_adapter_rejects_non_finite_time():
    try:
        renderer.render_kor_guller_frame(float("nan"), 1.0)
    except ValueError as exc:
        assert "finite" in str(exc)
    else:
        raise AssertionError("Non-finite time should be rejected")
