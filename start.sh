#!/usr/bin/env bash
# ============================================================
# RouteIQ — Intelligent Route Optimization System
# One-shot setup and run script (Python 3.13 compatible)
# ============================================================

set -e
GREEN='\033[0;32m'; CYAN='\033[0;36m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'

log()  { echo -e "${CYAN}[RouteIQ]${NC} $1"; }
ok()   { echo -e "${GREEN}✓${NC} $1"; }
warn() { echo -e "${YELLOW}⚠${NC} $1"; }
err()  { echo -e "${RED}✗${NC} $1"; exit 1; }

echo ""
echo -e "${CYAN}╔══════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║     RouteIQ — Intelligent Route Optimizer        ║${NC}"
echo -e "${CYAN}║     Classical + ML + Quantum Routing Engine      ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════════════╝${NC}"
echo ""

python3 --version >/dev/null 2>&1 || err "Python 3.11+ required"
node --version >/dev/null 2>&1 || err "Node.js 18+ required"

PYVER=$(python3 -c "import sys; print(sys.version_info.minor)")
log "Python 3.$PYVER detected"

# ── Backend ───────────────────────────────────────────────
log "Setting up Python backend..."
cd backend

# Remove stale venv (Python version mismatch)
if [ -d "venv" ]; then
    VENV_PY=$(venv/bin/python3 --version 2>/dev/null | grep -o '3\.[0-9]*' || echo "none")
    SYS_PY=$(python3 -c "import sys; print(f'3.{sys.version_info.minor}')")
    if [ "$VENV_PY" != "$SYS_PY" ]; then
        warn "Removing stale venv ($VENV_PY vs $SYS_PY)..."
        rm -rf venv
    fi
fi

if [ ! -d "venv" ]; then
    python3 -m venv venv
    ok "Virtual environment created"
fi

source venv/bin/activate

# CRITICAL: upgrade setuptools before any other install (Python 3.13 fix)
log "Upgrading pip + setuptools (Python 3.13 fix for pkg_resources)..."
pip install -q --upgrade "pip>=24.0" "setuptools>=70.0" "wheel>=0.43"
ok "pip/setuptools/wheel upgraded"

# Geospatial stack (install shapely before osmnx)
log "Installing geospatial libraries..."
pip install -q "shapely>=2.0.6" "pyproj>=3.6.1"
pip install -q "osmnx>=1.9.3"
ok "Geospatial stack ready"

# Core deps
log "Installing core dependencies..."
pip install -q \
    "fastapi>=0.111.0" \
    "uvicorn[standard]>=0.30.1" \
    "pydantic>=2.7.1" \
    "pydantic-settings>=2.3.0" \
    "networkx>=3.3" \
    "numpy>=1.26.4" \
    "pandas>=2.2.2" \
    "scikit-learn>=1.5.0" \
    "joblib>=1.4.2" \
    "scipy>=1.13.0" \
    "httpx>=0.27.0" \
    "aiohttp>=3.9.5" \
    "geopy>=2.4.1" \
    "python-dotenv>=1.0.1" \
    "loguru>=0.7.2" \
    "orjson>=3.10.3"
ok "Core dependencies installed"

# XGBoost (optional)
pip install -q "xgboost>=2.0.3" 2>/dev/null \
    && ok "XGBoost installed" \
    || warn "XGBoost skipped — using GradientBoosting fallback"

# Qiskit (optional, large)
log "Installing Qiskit (optional, ~1-2 min)..."
pip install -q "qiskit>=1.1.0" "qiskit-aer>=0.14.2" 2>/dev/null \
    && ok "Qiskit installed — full quantum enabled" \
    || warn "Qiskit skipped — simulated quantum annealing will be used"

# Env + dirs
if [ ! -f ".env" ]; then
    cat > .env << 'ENVEOF'
HOST=0.0.0.0
PORT=8000
DEBUG=true
LOG_LEVEL=info
OPENWEATHER_API_KEY=
OPENWEATHER_BASE_URL=https://api.openweathermap.org/data/2.5
REDIS_URL=redis://localhost:6379
CACHE_TTL=300
DEFAULT_CITY=Hyderabad, India
DEFAULT_LAT=17.3850
DEFAULT_LNG=78.4867
DEFAULT_GRAPH_DIST=5000
MODEL_DIR=./ml/models
QUANTUM_BACKEND=aer_simulator
QUANTUM_SHOTS=1024
QAOA_REPS=3
MAX_TSP_NODES=10
DEFAULT_VEHICLE_CAPACITY=4
MAX_VEHICLES=10
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173
ENVEOF
    warn "Created .env — add OPENWEATHER_API_KEY for live weather"
fi
mkdir -p data/cache/osmnx ml/models
ok "Directories ready"

log "Starting FastAPI backend on http://localhost:8000 ..."
uvicorn api.main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!
ok "Backend started (PID: $BACKEND_PID)"

cd ..

# ── Frontend ──────────────────────────────────────────────
log "Setting up React frontend..."
cd frontend

if [ ! -d "node_modules" ]; then
    npm install
    ok "Node modules installed"
fi

log "Starting Vite dev server on http://localhost:5173 ..."
npm run dev &
FRONTEND_PID=$!
ok "Frontend started (PID: $FRONTEND_PID)"

cd ..

echo ""
echo -e "${GREEN}╔══════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║  🚀 RouteIQ is running!                          ║${NC}"
echo -e "${GREEN}║                                                  ║${NC}"
echo -e "${GREEN}║  Frontend:  http://localhost:5173                ║${NC}"
echo -e "${GREEN}║  Backend:   http://localhost:8000                ║${NC}"
echo -e "${GREEN}║  API Docs:  http://localhost:8000/docs           ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "Press ${RED}Ctrl+C${NC} to stop all services"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo ''; log 'Services stopped.'" EXIT
wait