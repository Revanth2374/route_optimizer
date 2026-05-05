"""Pydantic models for API request/response validation."""

from pydantic import BaseModel, Field, field_validator
from typing import List, Optional, Dict, Any, Tuple
from enum import Enum
from datetime import datetime


class AlgorithmType(str, Enum):
    DIJKSTRA = "dijkstra"
    ASTAR = "astar"
    ML = "ml"
    QUANTUM = "quantum"
    ALL = "all"


class Priority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class LatLng(BaseModel):
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)

    @property
    def tuple(self) -> Tuple[float, float]:
        return (self.lat, self.lng)


class RouteRequest(BaseModel):
    origin: LatLng
    destination: LatLng
    algorithm: AlgorithmType = AlgorithmType.ALL
    weight: str = "travel_time"  # "length" | "travel_time"
    avoid_highways: bool = False
    departure_time: Optional[datetime] = None

    model_config = {"json_schema_extra": {
        "example": {
            "origin": {"lat": 17.3850, "lng": 78.4867},
            "destination": {"lat": 17.4239, "lng": 78.4738},
            "algorithm": "all"
        }
    }}


class RouteSegment(BaseModel):
    from_node: int
    to_node: int
    distance_m: float
    travel_time_s: float
    road_name: Optional[str] = None
    coordinates: List[Tuple[float, float]] = []


class RouteResult(BaseModel):
    algorithm: str
    path_nodes: List[int]
    total_distance_m: float
    total_time_s: float
    segments: List[RouteSegment] = []
    coordinates: List[List[float]] = []  # [[lat, lng], ...]
    traffic_factor: float = 1.0
    weather_factor: float = 1.0
    cost_score: float = 0.0
    metadata: Dict[str, Any] = {}


class RouteResponse(BaseModel):
    success: bool
    origin: LatLng
    destination: LatLng
    results: List[RouteResult]
    best_algorithm: str
    weather_conditions: Optional[Dict[str, Any]] = None
    computation_time_ms: float


# ─── Pickup & Delivery Models ───────────────────────────────────────────────

class TimeWindow(BaseModel):
    earliest: datetime
    latest: datetime


class DeliveryRequest(BaseModel):
    request_id: str
    pickup: LatLng
    dropoff: LatLng
    priority: Priority = Priority.MEDIUM
    num_passengers: int = Field(1, ge=1, le=10)
    weight_kg: float = Field(0.0, ge=0)
    pickup_window: Optional[TimeWindow] = None
    dropoff_window: Optional[TimeWindow] = None
    notes: Optional[str] = None


class Vehicle(BaseModel):
    vehicle_id: str
    current_location: LatLng
    capacity: int = Field(4, ge=1, le=20)
    speed_kmh: float = Field(40.0, gt=0)
    fuel_cost_per_km: float = Field(5.0, gt=0)  # INR per km
    available: bool = True


class VehicleRoutingRequest(BaseModel):
    requests: List[DeliveryRequest] = Field(..., min_length=1)
    vehicles: List[Vehicle] = Field(..., min_length=1)
    algorithm: AlgorithmType = AlgorithmType.ALL
    optimize_for: str = "time"  # "time" | "distance" | "cost" | "balanced"
    max_wait_minutes: int = Field(30, ge=0)

    model_config = {"json_schema_extra": {
        "example": {
            "requests": [
                {
                    "request_id": "req_001",
                    "pickup": {"lat": 17.3850, "lng": 78.4867},
                    "dropoff": {"lat": 17.4239, "lng": 78.4738},
                    "priority": "high",
                    "num_passengers": 2
                }
            ],
            "vehicles": [
                {
                    "vehicle_id": "v_001",
                    "current_location": {"lat": 17.3600, "lng": 78.4700},
                    "capacity": 4
                }
            ],
            "optimize_for": "balanced"
        }
    }}


class Stop(BaseModel):
    request_id: str
    stop_type: str  # "pickup" | "dropoff"
    location: LatLng
    estimated_arrival: Optional[datetime] = None
    sequence: int


class VehicleRoute(BaseModel):
    vehicle_id: str
    stops: List[Stop]
    total_distance_m: float
    total_time_s: float
    total_cost: float
    coordinates: List[List[float]] = []
    passengers_at_each_stop: List[int] = []


class VehicleRoutingResponse(BaseModel):
    success: bool
    algorithm: str
    vehicle_routes: List[VehicleRoute]
    unassigned_requests: List[str] = []
    total_distance_m: float
    total_time_s: float
    total_cost: float
    efficiency_score: float
    comparison: Optional[Dict[str, Any]] = None
    computation_time_ms: float


# ─── TSP Models ─────────────────────────────────────────────────────────────

class TSPRequest(BaseModel):
    locations: List[LatLng] = Field(..., min_length=2, max_length=15)
    start_index: int = 0
    return_to_start: bool = True
    algorithm: AlgorithmType = AlgorithmType.ALL


class TSPResponse(BaseModel):
    success: bool
    optimal_order: List[int]
    optimal_route_coords: List[List[float]]
    total_distance_m: float
    total_time_s: float
    algorithm_comparison: Dict[str, Any]
    quantum_circuit_depth: Optional[int] = None


# ─── Map Data Models ─────────────────────────────────────────────────────────

class GraphInfoResponse(BaseModel):
    city: str
    node_count: int
    edge_count: int
    bbox: Dict[str, float]
    crs: str
    avg_edge_length_m: float


class NearestNodeRequest(BaseModel):
    lat: float
    lng: float


class TrafficUpdate(BaseModel):
    edge_id: Tuple[int, int]
    congestion_factor: float = Field(..., ge=1.0, le=10.0)
    timestamp: datetime = Field(default_factory=datetime.utcnow)