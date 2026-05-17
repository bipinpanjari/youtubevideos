@echo off
REM Auto-Recap Builder - Setup Script for Windows

echo.
echo 🎬 Auto-Recap Builder Setup for Windows
echo ========================================
echo.

REM Check Python
echo Checking Python installation...
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python not found. Please install Python 3.8+ from https://www.python.org/
    pause
    exit /b 1
)
for /f "tokens=2" %%i in ('python --version 2^>^&1') do set PYTHON_VERSION=%%i
echo ✅ Python %PYTHON_VERSION% found

REM Check FFmpeg
echo.
echo Checking FFmpeg installation...
ffmpeg -version >nul 2>&1
if errorlevel 1 (
    echo ❌ FFmpeg not found
    echo Please download and install from: https://ffmpeg.org/download.html
    echo Then add FFmpeg to your PATH environment variable
    pause
    exit /b 1
)
echo ✅ FFmpeg found

REM Create virtual environment
echo.
echo Creating virtual environment...
python -m venv venv
call venv\Scripts\activate.bat
echo ✅ Virtual environment created

REM Upgrade pip
echo.
echo Upgrading pip...
python -m pip install --upgrade pip
echo ✅ Pip upgraded

REM Install dependencies
echo.
echo Installing dependencies (this may take a few minutes)...
pip install -r requirements.txt
if errorlevel 1 (
    echo ❌ Installation failed
    pause
    exit /b 1
)
echo ✅ Dependencies installed

echo.
echo ✅ Setup complete!
echo.
echo To run the application:
echo   1. Run start.bat (which will be created)
echo   OR manually:
echo   2. Run: venv\Scripts\activate.bat
echo   3. Run: streamlit run recap_builder.py
echo.
echo Your app will open at: http://localhost:8501
echo.
pause
