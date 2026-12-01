@echo off
setlocal
cd /d "%~dp0\Smart-Bus-Pass-Demo-FIXED"
set "JAVA_HOME=C:\Program Files\Java\jdk-25"
if exist "C:\Program Files\Java\jdk-25\bin" (
  set "PATH=C:\Program Files\Java\jdk-25\bin;%PATH%"
)
echo =================================================================
echo  [BACKEND] Starting SmartBus Java 25 REST API Server on Port 3001...
echo  - Virtual Threads Concurrency Engine (20,000+ Concurrent Requests)
echo  - SQLite WAL High-Throughput Database
echo  - Endpoints: http://localhost:3001/api/health
echo =================================================================
java --enable-native-access=ALL-UNNAMED -jar "target\smart-bus-pass.jar" --server 3001
endlocal
