@echo off
setlocal
cd /d "%~dp0"
set "JAVA_HOME=C:\Program Files\Java\jdk-25"
if exist "C:\Program Files\Java\jdk-25\bin" (
  set "PATH=C:\Program Files\Java\jdk-25\bin;%PATH%"
)
if exist "C:\Users\Syed Faizan Pasha\apache-maven-3.9.11-bin\apache-maven-3.9.11\bin" (
  set "PATH=C:\Users\Syed Faizan Pasha\apache-maven-3.9.11-bin\apache-maven-3.9.11\bin;%PATH%"
)
call mvn -q package -DskipTests
if errorlevel 1 (
  echo [ERROR] Build failed.
  pause
  exit /b 1
)
java --enable-native-access=ALL-UNNAMED -jar "target\smart-bus-pass.jar" --check
if errorlevel 1 (
  echo [ERROR] Self-check failed.
  pause
  exit /b 1
)
echo.
echo ========================================
echo [SUCCESS] Build and self-check complete!
echo ========================================
endlocal
