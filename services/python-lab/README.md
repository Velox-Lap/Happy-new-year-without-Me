# NEW YEAR.EXE 2027 — Private Python Lab Backend

A private Python 3.11 service that executes a restricted Python subset and streams live frames from the original multilingual 3D heart renderer to the website over WebSocket.

## Runtime architecture

- Original VELOX heart renderer is loaded from \`tools/heart_art/render_heart.py\`.
- Kor Güller procedural ASCII bouquet is integrated from `app/kor_guller_engine.py`; its original `diamondart.dev` HUD credit is retained, and a Pygame-to-JPEG adapter feeds the existing WebSocket output contract.
- Pygame runs headlessly with SDL's dummy video driver. NumPy computes the 3D geometry, surface normals, projection, lighting and particles.
- FastAPI + Uvicorn transports JPEG frames to the browser over WebSocket at up to 8 FPS.
- The heart camera yaw changes continuously. The browser receives each rendered frame as a binary WebSocket message.
- The authenticated WebSocket accepts `scene=heart` (default, 8 FPS) or `scene=kor-guller` (procedural ASCII bouquet, 3 FPS target). Kor Güller animates firelight, embers, glints and drifting petals from a time input.
- Output is rendered at 540 × 960. Two concurrent sessions are permitted, with a 30-minute maximum stream duration.
- A dedicated source editor sends code to a deliberately restricted Python runner. It supports variables, arithmetic, \`math\`, \`print\`, conditionals and bounded \`for range(...)\` loops. It does not expose arbitrary imports, filesystem access, network access, shell commands, dynamic execution or package installation.
- Access is protected by a shared access key. The backend exchanges it for a signed 12-hour session token. WebSocket authentication uses a negotiated subprotocol so the token is not placed in the URL.

## Environment variables

- \`PYTHON_LAB_ACCESS_KEY\`: shared private access key. Set this manually in Render and share it only with the two intended users.
- \`PYTHON_LAB_SIGNING_SECRET\`: signing key generated automatically by the Render Blueprint.
- \`ALLOWED_ORIGINS\`: comma-separated list of exact website origins allowed to connect.

Never put either secret in GitHub source code or frontend JavaScript.

## Local development

\`\`\`bash
cd services/python-lab
python -m venv .venv
# Activate the environment, then:
pip install -r requirements.txt
export PYTHON_LAB_ACCESS_KEY='replace-with-a-local-secret'
export PYTHON_LAB_SIGNING_SECRET='replace-with-at-least-32-random-characters'
export ALLOWED_ORIGINS='http://localhost:8000'
SDL_VIDEODRIVER=dummy SDL_AUDIODRIVER=dummy uvicorn app.main:app --reload --port 8000
\`\`\`

Health check: \`http://localhost:8000/health\`.

## Deploy

The repository-root \`render.yaml\` defines the Docker-based Render Web Service. Create a Blueprint from the repository. Render will generate the signing secret and prompt for the shared access key because it is configured with \`sync: false\`.

The Docker build context must remain the repository root because the Dockerfile copies the original Python source from \`tools/heart_art/render_heart.py\`.

The frontend uses the expected service origin \`https://new-year-exe-python-lab.onrender.com\`. Confirm the service URL shown by Render matches this origin after creation; if Render assigns a different hostname, update \`data-api-base\` in \`python-lab.html\`.

The Vercel website and its existing features remain independent of this Python service.
