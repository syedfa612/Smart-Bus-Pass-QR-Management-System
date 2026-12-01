@echo off
setlocal
cd /d "%~dp0"
echo =================================================================
echo  LAUNCHING SMARTBUS FULL-STACK WEB APPLICATION
echo  Backend: Java 25 Virtual Threads REST Server (Port 3001)
echo  Frontend: React 18 + Vite + TailwindCSS (Port 5173)
echo  Target Scale: 20,000+ Concurrent Users
echo =================================================================

start "SmartBus Java REST Backend" cmd /k "run-java-backend.bat"
timeout /t 3 /nobreak >nul
start "SmartBus React Frontend" cmd /k "run-react-frontend.bat"
timeout /t 3 /nobreak >nul

start http://localhost:5173/login

echo.
echo [SUCCESS] Both servers launched!
echo Access the application at: http://localhost:5173
echo.
endlocal
