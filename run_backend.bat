@echo off
title STYLEMEUP Backend API
cd /d "%~dp0backend"
echo ===================================================
echo Starting STYLEMEUP Backend API (FastAPI) on port 8000
echo ===================================================
call .venv\Scripts\activate.bat
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
pause
