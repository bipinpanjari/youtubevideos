@echo off
REM Auto-Recap Builder - Start Script for Windows

echo 🎬 Auto-Recap Builder
echo.

REM Check if venv exists
if not exist "venv\" (
    echo Virtual environment not found. Running setup...
    call setup.bat
)

REM Activate venv
call venv\Scripts\activate.bat

REM Start the app
echo Starting application...
echo Opening browser to http://localhost:8501
echo.
streamlit run recap_builder.py
