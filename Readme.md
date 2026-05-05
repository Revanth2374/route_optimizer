# 🚀 Intelligent Route Optimization System

A hybrid Classical + ML + Quantum route optimization platform for real-world logistics.

## Architecture Overview

```
route-optimizer/
├── backend/
│   ├── api/          # FastAPI endpoints
│   ├── ml/           # ML models (traffic, weather prediction)
│   ├── quantum/      # Qiskit-based TSP optimization
│   ├── data/         # OSMnx graph data & caching
│   └── utils/        # Shared utilities
├── frontend/
│   └── src/
│       ├── components/  # React components
│       ├── hooks/        # Custom React hooks
│       └── utils/        # API clients, helpers
└── docs/             # API documentation
```

## Quick Start

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn api.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Features
- 🗺️ Real map data via OpenStreetMap (OSMnx)
- 🤖 ML traffic/weather prediction
- ⚛️ Quantum TSP optimization (Qiskit/QAOA)
- 🚗 Multi-vehicle ride-sharing optimization
- ⏱️ Real-time dynamic rerouting
- 📊 Algorithm comparison dashboard# route_optimizer
