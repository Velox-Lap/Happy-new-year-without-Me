from app.renderer import HEIGHT, WIDTH, render_heart_frame


def test_renderer_returns_jpeg_frame():
    frame = render_heart_frame(0.4, 12)
    assert frame.startswith(b"\xff\xd8")
    assert len(frame) > 10_000
    assert WIDTH == 640
    assert HEIGHT == 480
