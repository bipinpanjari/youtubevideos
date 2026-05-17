@echo off
echo.
echo =============================================
echo   AI Video Maker - Start All Services
echo =============================================
echo.

echo [1/3] Killing old processes...
taskkill /F /IM node.exe >nul 2>&1
taskkill /F /IM python.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo [2/3] Starting Backend (Port 3000)...
start "AI Video Maker - Backend" cmd /k "cd backend && npm run dev"
timeout /t 3 /nobreak >nul

echo [3/3] Starting Content Converter Service (Port 5000)...
start "AI Video Maker - Content Converter" cmd /k "python content-converter-service.py"
timeout /t 2 /nobreak >nul

echo.
echo [4/4] Starting Frontend (Port 5173)...
start "AI Video Maker - Frontend" cmd /k "cd frontend && npm run dev"
timeout /t 3 /nobreak >nul

echo.
echo =============================================
echo ✓ All services starting!
echo =============================================
echo.
echo Frontend:        http://127.0.0.1:5173
echo Backend:        http://127.0.0.1:3000
echo Content Conv:   http://127.0.0.1:5000
echo.
echo Close this window when done.
echo.
pause
