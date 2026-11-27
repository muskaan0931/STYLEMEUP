@echo off
title STYLEMEUP Launcher
echo Starting STYLEMEUP System...
start "STYLEMEUP Backend (FastAPI)" cmd /k "%~dp0run_backend.bat"
timeout /t 3 /nobreak >nul
start "STYLEMEUP Frontend (Vite)" cmd /k "%~dp0run_frontend.bat"
echo System launching!
echo Backend:  http://127.0.0.1:8000/docs
echo Frontend: http://localhost:5173
