FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    SDL_VIDEODRIVER=dummy \
    SDL_AUDIODRIVER=dummy \
    PYGAME_HIDE_SUPPORT_PROMPT=1 \
    PORT=10000

RUN apt-get update && apt-get install -y --no-install-recommends \
    fonts-noto-core fonts-noto-cjk fonts-dejavu-core \
    libsdl2-2.0-0 libfreetype6 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY services/python-lab/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY services/python-lab/app ./app
COPY tools/heart_art/render_heart.py ./app/heart_engine.py

EXPOSE 10000
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port \${PORT:-10000} --proxy-headers"]
