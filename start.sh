
#!/bin/bash

echo "================================"
echo "       darulfonoun website"
echo "================================"

if ! command -v docker &> /dev/null; then
    echo "[ERROR] Docker is not installed!"
    exit 1
fi

if ! docker compose version &> /dev/null; then
    echo "[ERROR] Docker Compose is not available!"
    exit 1
fi

echo "[INFO] Building and starting project..."

if ! docker compose up -d --build; then
    echo "[ERROR] Failed to start project!"
    exit 1
fi

echo ""
echo "[SUCCESS] Project started!"
echo "URL: http://localhost:8000"
echo "Docs: http://localhost:8000/docs"
