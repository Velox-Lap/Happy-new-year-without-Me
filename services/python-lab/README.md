# NEW YEAR.EXE 2027 — Python Lab Backend

A separate Python 3.11 service that streams live frames from the original multilingual 3D heart program to the website over WebSocket.

## Runtime

- Original VELOX heart renderer from `tools/heart_art/render_heart.py`, ported into this service as `app/heart_engine.py`.
- Pygame runs headlessly with SDL's dummy video driver; NumPy computes the 3D geometry, surface normals, projection, lighting and particle placement.
- FastAPI + Uvicorn transports JPEG frames to the browser over WebSocket.
- The original heart's yaw is updated continuously, so the text-covered 3D heart rotates in real time.
- Output is rendered at 540 × 960, with a bounded frame rate and maximum two concurrent sessions.

The browser never runs Pygame. The backend executes the fixed renderer and streams its frames. It does **not** execute arbitrary user-submitted Python source, shell commands, file uploads or package installation.

## Local development

```bash
cd services/python-lab
python -m venv .venv
# Activate the environment, then:
pip install -r requirements.txt
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy uvicorn app.main:app --reload --port 8000
```

Health check: `http://localhost:8000/health`

## Deploy

The repository includes `render.yaml` for a Docker-based Render Web Service. Connect the GitHub repository in Render and create a Blueprint using the root-level `render.yaml` configuration at `services/python-lab/render.yaml` (or create a Docker Web Service using `services/python-lab/Dockerfile`).

The Docker build context is the repository root because the original Python source is copied from `tools/heart_art/render_heart.py`.

After deployment, copy the service's HTTPS origin and set it in `python-lab.html` as `data-api-base`. The frontend converts HTTPS to WSS automatically. Keep the service origin allowlist restricted to the website domains.

The Vercel static website and all existing website features remain independent of this service.
