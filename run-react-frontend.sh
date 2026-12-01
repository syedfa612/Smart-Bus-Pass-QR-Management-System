#!/usr/bin/env bash
# =================================================================
#  SmartBus React Frontend Launcher (macOS / Linux)
#  React 18 + Vite + TailwindCSS + Three.js | Port 5173
# =================================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/webapp/frontend"

echo "================================================================="
echo "  [FRONTEND] Starting SmartBus React Frontend on Port 5173..."
echo "  - React 18 + Vite + TailwindCSS + Three.js"
echo "  - Connected to Java REST API at http://localhost:3001"
echo "================================================================="

if ! command -v node &> /dev/null; then
    echo "❌ [ERROR] Node.js is not installed or not in PATH."
    echo "👉 Install Node.js using Homebrew: brew install node"
    echo "👉 Or download from: https://nodejs.org/"
    exit 1
fi

if [ ! -d "node_modules" ]; then
    echo "📦 node_modules not found. Running npm install..."
    npm install
fi

npm run dev
