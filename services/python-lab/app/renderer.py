"""Bounded, server-side 3D heart renderer.

This module renders one frame of a procedural 3D heart. It deliberately does
not execute user-supplied Python source. The browser controls a small set of
validated rendering parameters through the WebSocket API.
"""
from __future__ import annotations

import math
from io import BytesIO

import numpy as np
from PIL import Image, ImageDraw, ImageFont

WIDTH = 640
HEIGHT = 480
BACKGROUND = (8, 11, 18)
PHRASES = ("LOVE", "รัก", "愛", "사랑", "AMOUR", "永遠")


def _font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = (
        "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
        "/usr/share/fonts/truetype/noto/NotoSansThai-Regular.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    )
    for path in candidates:
        try:
            return ImageFont.truetype(path, size=size)
        except OSError:
            continue
    return ImageFont.load_default()


def render_heart_frame(angle: float, frame: int = 0) -> bytes:
    """Render a single rotating 3D heart frame as JPEG bytes."""
    image = Image.new("RGB", (WIDTH, HEIGHT), BACKGROUND)
    draw = ImageDraw.Draw(image, "RGB")

    # Subtle radial backdrop.
    for radius in range(220, 0, -8):
        alpha = 1.0 - radius / 240
        color = (int(8 + 13 * alpha), int(11 + 5 * alpha), int(18 + 18 * alpha))
        draw.ellipse(
            (WIDTH / 2 - radius * 1.45, HEIGHT / 2 - radius,
             WIDTH / 2 + radius * 1.45, HEIGHT / 2 + radius),
            outline=color, width=1,
        )

    # Parametric heart volume: radial layers fill the classic 2D heart contour,
    # while z supplies thickness. Rotate the volume around the vertical axis.
    theta = np.linspace(0, 2 * math.pi, 72, endpoint=False)
    radial = np.linspace(0.06, 1.0, 22)
    rr, tt = np.meshgrid(radial, theta, indexing="ij")
    outline_x = 16 * np.sin(tt) ** 3
    outline_y = (
        13 * np.cos(tt) - 5 * np.cos(2 * tt)
        - 2 * np.cos(3 * tt) - np.cos(4 * tt)
    )
    x = rr * outline_x
    y = rr * outline_y
    z = 5.2 * np.sqrt(np.maximum(0.0, 1.0 - rr ** 2))

    # Front and rear surfaces make the heart visibly volumetric.
    x_all = np.concatenate((x.ravel(), x.ravel()))
    y_all = np.concatenate((y.ravel(), y.ravel()))
    z_all = np.concatenate((z.ravel(), -z.ravel()))

    ca, sa = math.cos(angle), math.sin(angle)
    xr = x_all * ca + z_all * sa
    zr = -x_all * sa + z_all * ca
    yr = y_all

    camera = 58.0
    depth = camera + zr
    scale = 12_500.0 / np.maximum(depth, 8.0)
    px = WIDTH / 2 + xr * scale
    py = HEIGHT / 2 - (yr - 1.2) * scale

    # Draw rear-to-front so nearer points sit above distant points.
    order = np.argsort(depth)[::-1]
    for idx in order:
        sx, sy = int(px[idx]), int(py[idx])
        if sx < 12 or sx >= WIDTH - 12 or sy < 12 or sy >= HEIGHT - 12:
            continue
        depth_light = max(0.0, min(1.0, (camera - depth[idx]) / 18.0 + 0.55))
        hue = (math.sin(angle + idx * 0.013) + 1.0) / 2.0
        red = int(112 + 135 * hue * depth_light)
        green = int(35 + 95 * (1.0 - hue) * depth_light)
        blue = int(115 + 120 * depth_light)
        radius = 1 if depth[idx] > camera else 2
        draw.ellipse((sx-radius, sy-radius, sx+radius, sy+radius),
                     fill=(red, green, blue))

    # Orbiting particles.
    for i in range(54):
        phase = i * 2.399 + frame * 0.035
        orbit = 150 + 18 * math.sin(phase * 0.7)
        ox = WIDTH / 2 + math.cos(phase + angle * 0.18) * orbit
        oy = HEIGHT / 2 + math.sin(phase * 1.31) * orbit * 0.56
        radius = 1 if i % 4 else 2
        color = (220, 190, 145) if i % 3 == 0 else (112, 205, 235)
        draw.ellipse((ox-radius, oy-radius, ox+radius, oy+radius), fill=color)

    # Multilingual transmission labels.
    label_font = _font(13)
    for i, phrase in enumerate(PHRASES):
        phase = angle * 0.32 + i * (math.tau / len(PHRASES))
        tx = WIDTH / 2 + math.cos(phase) * 205
        ty = HEIGHT / 2 + math.sin(phase * 1.1) * 155
        draw.text((tx, ty), phrase, font=label_font, fill=(194, 202, 220), anchor="mm")

    # HUD.
    draw.text((24, 22), "PYTHON LAB  /  LIVE 3D RENDER", font=_font(12), fill=(216, 188, 130))
    draw.text((24, HEIGHT - 30), f"FRAME {frame:06d}  //  ROTATION {math.degrees(angle) % 360:05.1f} DEG",
              font=_font(11), fill=(123, 151, 177))

    output = BytesIO()
    image.save(output, format="JPEG", quality=78, optimize=True)
    return output.getvalue()
