#!/usr/bin/env bash
# ============ START ZAPVAULT ============
# Starts a small local web server in this folder and opens ZapVault in your browser.
# Close this terminal window (or press Ctrl+C) to stop it.
cd "$(dirname "$0")" || exit 1
PORT=8093   # v1 used 8080, v2 used 8090; a new port keeps each version separate
while ss -ltn 2>/dev/null | grep -q ":$PORT "; do PORT=$((PORT+1)); done
echo "ZapVault is running at http://localhost:$PORT  (press Ctrl+C to stop)"
( sleep 1; xdg-open "http://localhost:$PORT" >/dev/null 2>&1 ) &
python3 -m http.server "$PORT"
