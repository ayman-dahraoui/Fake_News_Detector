@echo off
echo Starting FakeNewsDetector API...
cd /d "%~dp0"
call .venv\Scripts\activate.bat
uvicorn api.main:app --host 127.0.0.1 --port 8000 --reload
pause
