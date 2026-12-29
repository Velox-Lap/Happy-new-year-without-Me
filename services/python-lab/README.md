# NEW YEAR.EXE 2027 — Python Lab Backend

A separate Python 3.11 service that streams server-rendered 3D heart frames to the website over WebSocket.

## Runtime

- FastAPI + Uvicorn
- NumPy + Pillow for a bounded procedural 3D renderer
- WebSocket binary JPEG frames at up to 10 FPS
- Maximum two concurrent render sessions
- Fixed renderer only; no arbitrary Python execution, shell access, uploads, or package installation

The browser never runs Pygame. This backend renders frames in Python and streams them to the browser.

## Local development

```bash
cd services/python-lab
python -m venv .venv
# Activate the environment, then:
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Health check: `http://localhost:8000/health`

## Deploy

The repository includes `render.yaml` for a Docker-based Render Web Service. Connect the GitHub repository in Render and select the Blueprint. The service exposes `/health` and `/ws/heart`.

After deployment, copy the service's HTTPS origin and set it in `python-lab.html` as `data-api-base`. The frontend converts HTTPS to WSS automatically. Keep the service origin allowlist restricted to the website domains.

The Vercel static website and all existing website features remain independent of this service.
