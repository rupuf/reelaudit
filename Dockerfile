FROM node:24-slim

WORKDIR /app

# Install Python 3, FFmpeg & OpenCV runtime libraries
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    python3-pip \
    python3-venv \
    ffmpeg \
    libgl1 \
    libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*

# Create isolated Python virtual environment for video signal telemetry
RUN python3 -m venv /opt/venv
ENV PYTHON_PATH=/opt/venv/bin/python

COPY scripts/requirements.txt ./scripts/requirements.txt
RUN /opt/venv/bin/pip install --no-cache-dir -r ./scripts/requirements.txt

COPY package*.json ./
RUN npm ci

COPY . .

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

RUN mkdir -p /app/data

ENV PORT=3000
ENV HOSTNAME=0.0.0.0
EXPOSE 3000

CMD ["sh", "-c", "NODE_OPTIONS=--max-old-space-size=320 npx next start -H 0.0.0.0 -p ${PORT:-3000}"]
