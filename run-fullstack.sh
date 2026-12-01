#!/usr/bin/env bash
# =================================================================
#  SmartBus Full-Stack Web Application Launcher (macOS / Linux)
#  Backend: Java REST Server (Port 3001)
#  Frontend: React 18 + Vite 3D WebApp (Port 5173)
# =================================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "================================================================="
echo "  LAUNCHING SMARTBUS FULL-STACK WEB APPLICATION (macOS / Linux)"
echo "  Backend: Java REST Server (Port 3001)"
echo "  Frontend: React 18 + Vite + TailwindCSS (Port 5173)"
echo "  Target Scale: 20,000+ Concurrent Users"
echo "================================================================="

# Check Java
if ! command -v java &> /dev/null; then
    echo "❌ [ERROR] Java is not installed or not in PATH."
    echo "👉 Install Java using Homebrew: brew install openjdk@21"
    echo "👉 Or download from: https://adoptium.net/"
    exit 1
fi

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ [ERROR] Node.js is not installed or not in PATH."
    echo "👉 Install Node.js using Homebrew: brew install node"
    echo "👉 Or download from: https://nodejs.org/"
    exit 1
fi

# Trap SIGINT (Ctrl+C) to clean up background processes
cleanup() {
    echo ""
    echo "🛑 Shutting down SmartBus servers..."
    if [ -n "$JAVA_PID" ]; then
        kill "$JAVA_PID" 2>/dev/null || true
    fi
    if [ -n "$VITE_PID" ]; then
        kill "$VITE_PID" 2>/dev/null || true
    fi
    # Clean up any remaining bindings on 3001 and 5173
    lsof -ti:3001 | xargs kill -9 2>/dev/null || true
    lsof -ti:5173 | xargs kill -9 2>/dev/null || true
    echo "✅ Servers stopped cleanly."
    exit 0
}

trap cleanup SIGINT SIGTERM EXIT

# 1. Start Java Backend
echo "🚀 [1/2] Starting Java REST Server on port 3001..."
cd "$SCRIPT_DIR/Smart-Bus-Pass-Demo-FIXED"
java -jar "target/smart-bus-pass.jar" --server 3001 &
JAVA_PID=$!
cd "$SCRIPT_DIR"

# Wait a moment for Java server to initialize
sleep 2

# 2. Check & Install Frontend Dependencies if needed
cd "$SCRIPT_DIR/webapp/frontend"
if [ ! -d "node_modules" ]; then
    echo "📦 node_modules not found. Running npm install (first-time setup)..."
    npm install
fi

# 3. Start React Frontend
echo "🚀 [2/2] Starting React Vite Frontend on port 5173..."
npm run dev &
VITE_PID=$!
cd "$SCRIPT_DIR"

# Wait for frontend to be ready
sleep 2

# 4. Open Browser on macOS
echo "🌐 Opening http://localhost:5173/login in your browser..."
if [[ "$OSTYPE" == "darwin"* ]]; then
    open "http://localhost:5173/login" 2>/dev/null || true
elif command -v xdg-open &> /dev/null; then
    xdg-open "http://localhost:5173/login" 2>/dev/null || true
fi

echo ""
echo "================================================================="
echo " [SUCCESS] SmartBus full-stack application is running!"
echo " 👉 Web Interface: http://localhost:5173/login"
echo " 👉 Java API Health: http://localhost:3001/api/health"
echo " Press Ctrl+C at any time in this window to stop both servers."
echo "================================================================="

# Wait indefinitely for processes
wait
