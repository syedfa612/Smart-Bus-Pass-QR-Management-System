@echo off
setlocal
cd /d "%~dp0"
if "%~1"=="--gui" goto RunGui
if "%~1"=="--swing" goto RunGui

echo =================================================================
echo  LAUNCHING SMARTBUS FULL-STACK WEB APPLICATION
echo  Backend: Java 25 Virtual Threads REST Server (Port 3001)
echo  Frontend: React 18 + Vite + TailwindCSS 3D WebApp (Port 5173)
echo  Scale: 20,000+ Concurrent Commuters
echo =================================================================
call run-fullstack.bat
goto End

:RunGui
echo [INFO] Launching legacy Swing Desktop GUI...
cd /d "%~dp0Smart-Bus-Pass-Demo-FIXED"
call run-demo.bat %*

:End
endlocal
