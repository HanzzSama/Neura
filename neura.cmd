@echo off
if exist "%~dp0venv\Scripts\python.exe" (
    "%~dp0venv\Scripts\python.exe" -m neura_cli %*
) else (
    python -m neura_cli %*
)
