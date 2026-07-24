#!/bin/bash

# Target data directory in App Data Directory (bypasses space/ampersand path parsing issues)
DATA_DIR="/Users/binoy/.gemini/antigravity-ide/mysql_data"
LOG_FILE="$DATA_DIR/mysql.log"
PID_FILE="$DATA_DIR/mysql.pid"
SOCKET_FILE="$DATA_DIR/mysql.sock"

echo "Using MySQL Data Directory: $DATA_DIR"

# Initialize MySQL data dir if it does not exist
if [ ! -d "$DATA_DIR" ]; then
    echo "Initializing local MySQL data directory..."
    mkdir -p "$DATA_DIR"
    /opt/homebrew/bin/mysqld --no-defaults --initialize-insecure --datadir="$DATA_DIR" --innodb-use-native-aio=OFF
    if [ $? -ne 0 ]; then
        echo "Error: Failed to initialize MySQL data directory."
        exit 1
    fi
fi

# Check if MySQL is already running
if [ -f "$PID_FILE" ]; then
    PID=$(cat "$PID_FILE")
    if ps -p "$PID" > /dev/null; then
        echo "MySQL is already running with PID $PID."
        exit 0
    fi
    # If not running but stale pid file, remove it
    rm -f "$PID_FILE"
fi

echo "Starting local MySQL server on port 3306..."
/opt/homebrew/bin/mysqld \
    --no-defaults \
    --datadir="$DATA_DIR" \
    --port=3306 \
    --socket="$SOCKET_FILE" \
    --pid-file="$PID_FILE" \
    --mysqlx=OFF \
    --innodb-use-native-aio=OFF \
    > "$LOG_FILE" 2>&1 &

# Wait for MySQL to be ready
echo "Waiting for MySQL to start..."
for i in {1..15}; do
    if /opt/homebrew/bin/mysqladmin --socket="$SOCKET_FILE" -u root ping >/dev/null 2>&1; then
        echo "MySQL started successfully!"
        exit 0
    fi
    sleep 1
done

echo "Error: MySQL failed to start. Check log file: $LOG_FILE"
exit 1
