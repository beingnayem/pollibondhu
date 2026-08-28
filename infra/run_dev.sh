#!/bin/bash
# Exit on error
set -e

echo "=========================================================="
echo " Starting PolliBondhu Development Environment..."
echo "=========================================================="

# Check if Docker is available
if command -v docker &> /dev/null; then
    # Check if docker-compose or docker compose is available
    if docker compose version &> /dev/null; then
        echo "Docker Compose plugin detected. Launching containers..."
        docker compose up --build
    elif command -v docker-compose &> /dev/null; then
        echo "Legacy docker-compose detected. Launching containers..."
        docker-compose up --build
    else
        echo "Docker is installed but compose plugin is missing. Starting local fallback..."
        RUN_LOCAL=true
    fi
else
    echo "Docker is not detected on this system. Falling back to local process runner..."
    RUN_LOCAL=true
fi

if [ "$RUN_LOCAL" = true ]; then
    echo "----------------------------------------------------------"
    echo " Starting Local Fallback Services..."
    echo "----------------------------------------------------------"
    
    # Track the script root directory
    ROOT_DIR=$(pwd)
    
    # 1. Initialize and run Backend in virtual environment
    echo "Initializing Python Backend..."
    if [ ! -d "$ROOT_DIR/backend/.venv" ]; then
        echo "Creating Python virtual environment in backend/.venv..."
        python3 -m venv "$ROOT_DIR/backend/.venv"
    fi
    
    # Activate virtual environment and install packages
    source "$ROOT_DIR/backend/.venv/bin/activate"
    echo "Installing Python packages..."
    pip install -q -r "$ROOT_DIR/backend/requirements.txt"
    
    echo "Booting FastAPI backend on http://127.0.0.1:8000..."
    PYTHONPATH="$ROOT_DIR/backend" "$ROOT_DIR/backend/.venv/bin/uvicorn" app.main:app --host 127.0.0.1 --port 8000 &
    BACKEND_PID=$!
    
    # 2. Initialize and run Frontend
    echo "Initializing React Frontend..."
    cd "$ROOT_DIR/frontend"
    if [ ! -d "node_modules" ]; then
        echo "Installing npm dependencies..."
        npm install --no-audit --no-fund
    fi
    
    echo "Booting Vite frontend (Vite Proxy: /api -> http://127.0.0.1:8000)..."
    npm run dev &
    FRONTEND_PID=$!
    
    # Trap SIGINT, SIGTERM and EXIT signals to terminate background processes clean
    cleanup() {
        echo ""
        echo "=========================================================="
        echo " Stopping local background services (PID $BACKEND_PID, $FRONTEND_PID)..."
        echo "=========================================================="
        kill $BACKEND_PID $FRONTEND_PID 2>/dev/null || true
        exit 0
    }
    
    trap cleanup SIGINT SIGTERM EXIT
    
    # Keep script alive and wait for services
    wait
fi
