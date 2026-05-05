"""
Route Optimization System - FastAPI Main Application
Hybrid Classical + ML + Quantum routing engine
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from contextlib import asynccontextmanager
from loguru import logger
import sys

from api.routes import router as api_router
from api.config import settings
from data.graph_manager import GraphManager
from ml.predictor import RouteMLPredictor
from quantum.optimizer import QuantumRouteOptimizer

# Configure logging
logger.remove()
logger.add(sys.stdout, level=settings.LOG_LEVEL.upper(), colorize=True,
           format="<green>{time:HH:mm:ss}</green> | <level>{level}</level> | {message}")

# Global state
app_state: dict = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize and cleanup app resources."""
    logger.info("🚀 Starting Route Optimization System...")
    
    # Initialize graph manager (loads OSM data)
    graph_mgr = GraphManager(
        city=settings.DEFAULT_CITY,
        dist=settings.DEFAULT_GRAPH_DIST
    )
    await graph_mgr.initialize()
    app_state["graph_manager"] = graph_mgr
    logger.info(f"✅ Graph loaded: {graph_mgr.node_count} nodes, {graph_mgr.edge_count} edges")
    
    # Initialize ML predictor
    ml_predictor = RouteMLPredictor(model_dir=settings.MODEL_DIR)
    ml_predictor.load_or_train(graph_mgr.graph)
    app_state["ml_predictor"] = ml_predictor
    logger.info("✅ ML models ready")
    
    # Initialize quantum optimizer
    quantum_opt = QuantumRouteOptimizer(
        backend=settings.QUANTUM_BACKEND,
        shots=settings.QUANTUM_SHOTS,
        qaoa_reps=settings.QAOA_REPS
    )
    app_state["quantum_optimizer"] = quantum_opt
    logger.info(f"✅ Quantum optimizer ready (backend: {settings.QUANTUM_BACKEND})")
    
    yield  # App runs here
    
    logger.info("Shutting down...")
    app_state.clear()


app = FastAPI(
    title="Intelligent Route Optimization API",
    description="""
    ## Hybrid Classical + ML + Quantum Route Optimization
    
    Features:
    - **Classical**: Dijkstra / A* on real OSM road networks
    - **ML**: XGBoost traffic & weather-aware routing
    - **Quantum**: QAOA-based TSP for complex multi-stop problems
    - **Ride-sharing**: Multi-vehicle pickup & delivery optimization
    """,
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

# Middleware
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes
app.include_router(api_router, prefix="/api/v1")


@app.get("/health")
async def health_check():
    graph_mgr = app_state.get("graph_manager")
    return {
        "status": "healthy",
        "graph_nodes": graph_mgr.node_count if graph_mgr else 0,
        "graph_edges": graph_mgr.edge_count if graph_mgr else 0,
        "ml_ready": "ml_predictor" in app_state,
        "quantum_ready": "quantum_optimizer" in app_state,
    }


def get_graph_manager() -> GraphManager:
    if "graph_manager" not in app_state:
        raise HTTPException(503, "Graph not initialized")
    return app_state["graph_manager"]


def get_ml_predictor() -> RouteMLPredictor:
    if "ml_predictor" not in app_state:
        raise HTTPException(503, "ML predictor not initialized")
    return app_state["ml_predictor"]


def get_quantum_optimizer() -> QuantumRouteOptimizer:
    if "quantum_optimizer" not in app_state:
        raise HTTPException(503, "Quantum optimizer not initialized")
    return app_state["quantum_optimizer"]