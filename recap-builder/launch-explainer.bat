@echo off
REM Video Explainer & Auto-Editor Launcher for AI Video Maker

echo.
echo 🎬 AI Video Explainer & Auto-Editor
echo ===================================
echo.

cd /d "%~dp0"

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python not found. Please install Python 3.8+ from https://www.python.org/
    echo    Make sure to check "Add Python to PATH" during installation.
    pause
    exit /b 1
)

echo ✅ Python found

REM Check if Streamlit is installed
python -m pip show streamlit >nul 2>&1
if errorlevel 1 (
    echo.
    echo 📦 Installing Streamlit and dependencies...
    python -m pip install -q streamlit moviepy scenedetect yt-dlp google-generativeai requests pillow opencv-python
    if errorlevel 1 (
        echo ❌ Failed to install dependencies
        pause
        exit /b 1
    )
    echo ✅ Dependencies installed
)

echo.
echo 🚀 Starting Video Explainer...
echo    Opening http://localhost:8501
echo.
echo Press Ctrl+C to stop the server
echo.

python -m streamlit run video_explainer.py

pause
