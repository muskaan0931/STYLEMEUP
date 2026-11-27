@echo off
title STYLEMEUP Launcher
echo ===================================================
echo Launching STYLEMEUP Backend and Frontend concurrently
echo ===================================================
start "STYLEMEUP Backend (FastAPI)" cmd /k "cd /d "%~dp0backend" && call .venv\Scripts\activate.bat && python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"
timeout /t 3 /nobreak >nul
start "STYLEMEUP Frontend (Vite)" cmd /k "cd /d "%~dp0frontend" && npm run dev"
echo ===================================================
echo Applications launched in separate windows!
echo Backend API: http://127.0.0.1:8000/docs
echo Frontend UI: http://localhost:5173
echo ===================================================
pause
