#!/usr/bin/env bash
# =================================================================
#  SmartBus Main Entry Point (macOS / Linux)
# =================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [ "$1" == "--gui" ] || [ "$1" == "--swing" ]; then
    echo "[INFO] Launching legacy Swing Desktop GUI..."
    cd "$SCRIPT_DIR/Smart-Bus-Pass-Demo-FIXED"
    java -jar "target/smart-bus-pass.jar" --gui
else
    ./run-fullstack.sh
fi
