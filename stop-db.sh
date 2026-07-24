#!/bin/bash

# Target data directory in App Data Directory
DATA_DIR="/Users/binoy/.gemini/antigravity-ide/mysql_data"
PID_FILE="$DATA_DIR/mysql.pid"
SOCKET_FILE="$DATA_DIR/mysql.sock"

if [ -f "$PID_FILE" ]; then
    PID=$(cat "$PID_FILE")
    echo "Stopping local MySQL server running with PID $PID..."
    kill "$PID"
    
    # Wait for MySQL to shutdown
    for i in {1..15}; do
        if ! ps -p "$PID" > /dev/null; then
            echo "MySQL stopped successfully."
            rm -f "$PID_FILE"
            rm -f "$SOCKET_FILE"
            exit 0
        fi
        sleep 1
    done
    echo "Error: MySQL failed to stop in time."
    exit 1
else
    echo "MySQL PID file not found. Is it running?"
    exit 0
fi
