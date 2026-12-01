#!/usr/bin/env bash
# =================================================================
#  SmartBus Java REST API Server Launcher (macOS / Linux)
#  Virtual Threads Concurrency Engine | SQLite WAL | Port 3001
# =================================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/Smart-Bus-Pass-Demo-FIXED"

echo "================================================================="
echo "  [BACKEND] Starting SmartBus Java REST API Server on Port 3001..."
echo "  - Virtual Threads Concurrency Engine (20,000+ Concurrent Requests)"
echo "  - SQLite WAL High-Throughput Database"
echo "  - Serving SPA & API: http://localhost:3001"
echo "================================================================="

if ! command -v java &> /dev/null; then
    echo "❌ [ERROR] Java is not installed or not in PATH."
    echo "👉 Install Java using Homebrew: brew install openjdk@21"
    echo "👉 Or download from: https://adoptium.net/"
    exit 1
fi

java -jar "target/smart-bus-pass.jar" --server 3001
