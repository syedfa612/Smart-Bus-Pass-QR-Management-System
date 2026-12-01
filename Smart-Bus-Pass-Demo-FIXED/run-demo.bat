@echo off
setlocal
cd /d "%~dp0"

if exist "C:\Program Files\Java\jdk-25\bin" (
  set "JAVA_HOME=C:\Program Files\Java\jdk-25"
  set "PATH=C:\Program Files\Java\jdk-25\bin;%PATH%"
)
if exist "C:\Users\Syed Faizan Pasha\apache-maven-3.9.11-bin\apache-maven-3.9.11\bin" (
  set "PATH=C:\Users\Syed Faizan Pasha\apache-maven-3.9.11-bin\apache-maven-3.9.11\bin;%PATH%"
)

if "%1"=="--build" (
  echo [INFO] Rebuilding latest source files...
  call mvn -q package -DskipTests
) else if not exist "target\smart-bus-pass.jar" (
  echo [INFO] Building Smart Public Transport System...
  call mvn -q package -DskipTests
)

echo.
echo =======================================================
echo  SMART PUBLIC TRANSPORT - ROUTE ISSUE ^& PASS SYSTEM
echo  2026 SaaS UI with Live Interactive Map ^& Animations
echo =======================================================
echo.
echo Starting application...
java --enable-native-access=ALL-UNNAMED -jar "target\smart-bus-pass.jar"
if errorlevel 1 (
  echo.
  echo [ERROR] Application exited with an error.
  pause
)
endlocal
