
@echo off
title darulfonoun website

echo ================================
echo       darulfonoun website
echo ================================

docker --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker is not installed!
    pause
    exit /b 1
)

docker compose version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker Compose is not available!
    pause
    exit /b 1
)

echo.
echo [INFO] Building and starting project...
docker compose up -d --build

if errorlevel 1 (
    echo [ERROR] Failed to start project!
    pause
    exit /b 1
)

echo.
echo [SUCCESS] Project started!
echo URL: http://localhost:8000
echo Docs: http://localhost:8000/docs
echo.

pause
