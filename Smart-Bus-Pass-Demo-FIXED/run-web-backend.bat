@echo off
setlocal
cd /d "%~dp0"
set "JAVA_HOME=C:\Program Files\Java\jdk-25"
if exist "C:\Program Files\Java\jdk-25\bin" (
  set "PATH=C:\Program Files\Java\jdk-25\bin;%PATH%"
)
if not exist "target\smart-bus-pass.jar" (
  echo [INFO] JAR not found. Building with Maven...
  call build-and-check.bat
)
echo =================================================================
echo  Starting SmartBus Java REST API Server on Port 3001...
echo  Virtual Threads enabled for 20,000+ concurrent requests
echo =================================================================
java --enable-native-access=ALL-UNNAMED -jar "target\smart-bus-pass.jar" --server 3001
endlocal
