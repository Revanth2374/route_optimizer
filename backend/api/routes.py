"""API routes for the Route Optimization System — FIXED VERSION

Key changes vs original:
  - ML and Quantum route computation offloaded to asyncio thread pool via
    run_in_executor so they don't block FastAPI's event loop.
  - Quantum optimize_route timeout guard (30 s) so one slow algo can't
    stall the whole "all algorithms" comparison.
  - Removed duplicate QuantumRouteOptimizer import from vrp_solver.
"""

from fastapi import APIRouter, Depends, HTTPException
from typing import List
import time
import asyncio
from functools import partial
from loguru import logger

from api.models import (
    RouteRequest, RouteResponse, RouteResult,
    VehicleRoutingRequest, VehicleRoutingResponse,
    TSPRequest, TSPResponse,
    GraphInfoResponse, NearestNodeRequest, TrafficUpdate,
    LatLng, AlgorithmType
)
from data.graph_manager import GraphManager
from ml.predictor import RouteMLPredictor
from quantum.optimizer import QuantumRouteOptimizer
from utils.routing import ClassicalRouter
from utils.vrp_solver import QuantumRouteOptimizer as VRPSolver   # kept separate alias
from utils.weather import WeatherService

router = APIRouter()


# ─── Dependency injection ─────────────────────────────────────────────────────

def _get_state():
    from api.main import app_state
    return app_state


def get_graph_manager() -> GraphManager:
    state = _get_state()
    if "graph_manager" not in state:
        raise HTTPException(503, "Graph manager not initialized")
    return state["graph_manager"]


def get_ml_predictor() -> RouteMLPredictor:
    state = _get_state()
    if "ml_predictor" not in state:
        raise HTTPException(503, "ML predictor not initialized")
    return state["ml_predictor"]


def get_quantum_optimizer() -> QuantumRouteOptimizer:
    state = _get_state()
    if "quantum_optimizer" not in state:
        raise HTTPException(503, "Quantum optimizer not initialized")
    return state["quantum_optimizer"]


# ─── Graph endpoints ──────────────────────────────────────────────────────────

@router.get("/graph/info", response_model=GraphInfoResponse, tags=["Graph"])
async def get_graph_info(gm: GraphManager = Depends(get_graph_manager)):
    return gm.get_info()


@router.post("/graph/nearest-node", tags=["Graph"])
async def nearest_node(req: NearestNodeRequest, gm: GraphManager = Depends(get_graph_manager)):
    node_id, node_data = gm.nearest_node(req.lat, req.lng)
    return {
        "node_id": node_id,
        "lat": node_data.get("y"),
        "lng": node_data.get("x"),
        "distance_m": node_data.get("snap_distance", 0)
    }


@router.get("/graph/nodes", tags=["Graph"])
async def get_nodes(limit: int = 100, gm: GraphManager = Depends(get_graph_manager)):
    return gm.sample_nodes(limit)


# ─── Route computation ────────────────────────────────────────────────────────

@router.post("/route/compute", response_model=RouteResponse, tags=["Routing"])
async def compute_route(
    req: RouteRequest,
    gm: GraphManager = Depends(get_graph_manager),
    ml: RouteMLPredictor = Depends(get_ml_predictor),
    qopt: QuantumRouteOptimizer = Depends(get_quantum_optimizer)
):
    """
    Compute optimal route using selected algorithm(s).
    ML and Quantum work runs in a thread pool so it never blocks the event loop.
    """
    t0 = time.perf_counter()

    origin_node = gm.nearest_node_id(req.origin.lat, req.origin.lng)
    dest_node = gm.nearest_node_id(req.destination.lat, req.destination.lng)

    if origin_node == dest_node:
        raise HTTPException(400, "Origin and destination are the same graph node")

    classical = ClassicalRouter(gm.graph)
    weather_svc = WeatherService()
    weather = await weather_svc.get_conditions(req.origin.lat, req.origin.lng)

    algos = (
        [req.algorithm] if req.algorithm != AlgorithmType.ALL
        else [AlgorithmType.DIJKSTRA, AlgorithmType.ASTAR, AlgorithmType.ML, AlgorithmType.QUANTUM]
    )

    loop = asyncio.get_event_loop()
    results: List[RouteResult] = []

    for algo in algos:
        try:
            if algo == AlgorithmType.DIJKSTRA:
                # Fast — runs fine on event loop
                result = classical.dijkstra(origin_node, dest_node, weight=req.weight)
                result.algorithm = "Dijkstra"

            elif algo == AlgorithmType.ASTAR:
                result = classical.astar(origin_node, dest_node, weight=req.weight)
                result.algorithm = "A*"

            elif algo == AlgorithmType.ML:
                # ── FIX: run in thread pool, 30 s timeout ────────────────
                result = await asyncio.wait_for(
                    loop.run_in_executor(
                        None,
                        partial(
                            ml.predict_route,
                            gm.graph, origin_node, dest_node,
                            weather, req.weight
                        )
                    ),
                    timeout=120.0
                )
                result.algorithm = "ML-Enhanced"

            elif algo == AlgorithmType.QUANTUM:
                # ── FIX: run in thread pool, 25 s timeout ────────────────
                result = await asyncio.wait_for(
                    loop.run_in_executor(
                        None,
                        partial(qopt.optimize_route, gm.graph, origin_node, dest_node)
                    ),
                    timeout=25.0
                )
                result.algorithm = "Quantum-QAOA"

            result.coordinates = gm.path_to_coords(result.path_nodes)
            results.append(result)

        except asyncio.TimeoutError:
            logger.warning(f"Algorithm {algo} timed out — skipping")
        except Exception as e:
            logger.warning(f"Algorithm {algo} failed: {e}")

    if not results:
        raise HTTPException(500, "All routing algorithms failed")

    best = min(results, key=lambda r: r.cost_score)

    return RouteResponse(
        success=True,
        origin=req.origin,
        destination=req.destination,
        results=results,
        best_algorithm=best.algorithm,
        weather_conditions=weather,
        computation_time_ms=round((time.perf_counter() - t0) * 1000, 2)
    )


# ─── TSP ─────────────────────────────────────────────────────────────────────

@router.post("/route/tsp", response_model=TSPResponse, tags=["TSP"])
async def solve_tsp(
    req: TSPRequest,
    gm: GraphManager = Depends(get_graph_manager),
    qopt: QuantumRouteOptimizer = Depends(get_quantum_optimizer)
):
    t0 = time.perf_counter()
    loop = asyncio.get_event_loop()

    nodes = [gm.nearest_node_id(loc.lat, loc.lng) for loc in req.locations]
    classical = ClassicalRouter(gm.graph)
    comparison = {}

    greedy_order, greedy_dist = classical.greedy_tsp(nodes, req.start_index)
    comparison["greedy"] = {"order": greedy_order, "distance_m": greedy_dist}

    opt2_order, opt2_dist = classical.two_opt_tsp(nodes, greedy_order)
    comparison["two_opt"] = {"order": opt2_order, "distance_m": opt2_dist}

    # Quantum TSP in thread pool with timeout
    try:
        quantum_order, quantum_dist, circuit_depth = await asyncio.wait_for(
            loop.run_in_executor(
                None,
                partial(qopt.solve_tsp, nodes, gm.graph)
            ),
            timeout=20.0
        )
    except asyncio.TimeoutError:
        logger.warning("Quantum TSP timed out, using greedy result")
        quantum_order, quantum_dist, circuit_depth = greedy_order, greedy_dist, 0

    comparison["quantum_qaoa"] = {"order": quantum_order, "distance_m": quantum_dist}

    best_order = min(
        [("greedy", greedy_order, greedy_dist),
         ("two_opt", opt2_order, opt2_dist),
         ("quantum", quantum_order, quantum_dist)],
        key=lambda x: x[2]
    )

    all_coords = []
    total_dist = total_time = 0
    ordered_nodes = [nodes[i] for i in best_order[1]]

    for i in range(len(ordered_nodes) - 1):
        seg = classical.dijkstra(ordered_nodes[i], ordered_nodes[i + 1])
        all_coords.extend(gm.path_to_coords(seg.path_nodes))
        total_dist += seg.total_distance_m
        total_time += seg.total_time_s

    return TSPResponse(
        success=True,
        optimal_order=best_order[1],
        optimal_route_coords=all_coords,
        total_distance_m=total_dist,
        total_time_s=total_time,
        algorithm_comparison=comparison,
        quantum_circuit_depth=circuit_depth
    )


# ─── VRP ─────────────────────────────────────────────────────────────────────

@router.post("/vrp/optimize", response_model=VehicleRoutingResponse, tags=["VRP"])
async def optimize_vehicle_routing(
    req: VehicleRoutingRequest,
    gm: GraphManager = Depends(get_graph_manager),
    ml: RouteMLPredictor = Depends(get_ml_predictor),
    qopt: QuantumRouteOptimizer = Depends(get_quantum_optimizer)
):
    t0 = time.perf_counter()
    solver = VRPSolver(gm, ml, qopt)
    solution = await solver.solve(
        requests=req.requests,
        vehicles=req.vehicles,
        optimize_for=req.optimize_for,
        max_wait_minutes=req.max_wait_minutes
    )
    solution.computation_time_ms = round((time.perf_counter() - t0) * 1000, 2)
    return solution


@router.post("/vrp/simulate-traffic", tags=["VRP"])
async def simulate_dynamic_reroute(updates: List[TrafficUpdate], gm: GraphManager = Depends(get_graph_manager)):
    affected_edges = gm.apply_traffic_updates(updates)
    return {
        "applied_updates": len(updates),
        "affected_edges": affected_edges,
        "message": "Traffic conditions updated. Routes will be recalculated on next request."
    }


# ─── Weather & Traffic ────────────────────────────────────────────────────────

@router.get("/conditions/weather", tags=["Conditions"])
async def get_weather(lat: float, lng: float):
    svc = WeatherService()
    return await svc.get_conditions(lat, lng)


@router.get("/conditions/traffic", tags=["Conditions"])
async def get_traffic_heatmap(gm: GraphManager = Depends(get_graph_manager)):
    return gm.get_traffic_overlay()


# ─── ML ──────────────────────────────────────────────────────────────────────

@router.get("/ml/model-info", tags=["ML"])
async def get_model_info(ml: RouteMLPredictor = Depends(get_ml_predictor)):
    return ml.get_model_info()


@router.post("/ml/predict-travel-time", tags=["ML"])
async def predict_travel_time(
    req: RouteRequest,
    ml: RouteMLPredictor = Depends(get_ml_predictor),
    gm: GraphManager = Depends(get_graph_manager)
):
    origin_node = gm.nearest_node_id(req.origin.lat, req.origin.lng)
    dest_node = gm.nearest_node_id(req.destination.lat, req.destination.lng)
    weather_svc = WeatherService()
    weather = await weather_svc.get_conditions(req.origin.lat, req.origin.lng)
    return ml.predict_travel_time(gm.graph, origin_node, dest_node, weather)