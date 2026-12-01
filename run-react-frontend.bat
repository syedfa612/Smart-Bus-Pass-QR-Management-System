@echo off
setlocal
cd /d "%~dp0\webapp\frontend"
echo =================================================================
echo  [FRONTEND] Starting SmartBus React Frontend on Port 5173...
echo  - React 18 + Vite + TailwindCSS + TanStack Query
echo  - Connected to Java REST API at http://localhost:3001
echo =================================================================
call npm run dev
endlocal
