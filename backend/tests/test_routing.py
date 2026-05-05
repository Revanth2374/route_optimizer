"""
Test suite for the Route Optimization System backend.
Run with: pytest tests/ -v
"""

import pytest
import numpy as np
import networkx as nx
from unittest.mock import MagicMock, AsyncMock

# ── Classical Routing Tests ───────────────────────────────────────────────────

def make_test_graph():
    """Build a small synthetic road graph for testing."""
    G = nx.MultiDiGraph()
    # 5 nodes in a grid
    nodes = {
        1: {"y": 17.38, "x": 78.47},
        2: {"y": 17.39, "x": 78.47},
        3: {"y": 17.40, "x": 78.47},
        4: {"y": 17.38, "x": 78.48},
        5: {"y": 17.40, "x": 78.48},
    }
    for nid, data in nodes.items():
        G.add_node(nid, **data)

    edges = [(1, 2, 500, 45), (2, 3, 600, 54), (1, 4, 400, 36),
             (4, 5, 700, 63), (3, 5, 300, 27), (2, 4, 800, 72)]
    for u, v, length, tt in edges:
        G.add_edge(u, v, length=length, travel_time=tt, speed_kph=40,
                   highway="residential", name=f"Road {u}-{v}")
        G.add_edge(v, u, length=length, travel_time=tt, speed_kph=40,
                   highway="residential", name=f"Road {v}-{u}")
    return G


class TestClassicalRouter:
    def setup_method(self):
        import sys
        sys.path.insert(0, '/home/claude/route-optimizer/backend')
        from utils.routing import ClassicalRouter
        self.G = make_test_graph()
        self.router = ClassicalRouter(self.G)

    def test_dijkstra_finds_path(self):
        result = self.router.dijkstra(1, 3, weight="travel_time")
        assert result.path_nodes[0] == 1
        assert result.path_nodes[-1] == 3
        assert result.total_distance_m > 0
        assert result.total_time_s > 0

    def test_astar_finds_path(self):
        result = self.router.astar(1, 3, weight="travel_time")
        assert 1 in result.path_nodes
        assert 3 in result.path_nodes

    def test_dijkstra_vs_astar_same_cost(self):
        d = self.router.dijkstra(1, 5, weight="travel_time")
        a = self.router.astar(1, 5, weight="travel_time")
        assert abs(d.total_time_s - a.total_time_s) < 1.0  # within 1 second

    def test_greedy_tsp(self):
        nodes = [1, 2, 3, 4, 5]
        order, dist = self.router.greedy_tsp(nodes)
        assert len(order) == 5
        assert set(order) == {0, 1, 2, 3, 4}
        assert dist > 0

    def test_two_opt_improves_or_equal(self):
        nodes = [1, 2, 3, 4, 5]
        greedy_order, greedy_dist = self.router.greedy_tsp(nodes)
        opt_order, opt_dist = self.router.two_opt_tsp(nodes, greedy_order)
        assert opt_dist <= greedy_dist + 1e-6  # 2-opt never worsens


class TestMLPredictor:
    def setup_method(self):
        import sys
        sys.path.insert(0, '/home/claude/route-optimizer/backend')
        from ml.predictor import RouteMLPredictor
        self.predictor = RouteMLPredictor(model_dir="/tmp/test_models")
        G = make_test_graph()
        self.predictor.load_or_train(G)

    def test_congestion_prediction_range(self):
        features = {"highway": "primary", "length": 500, "speed_kph": 50, "travel_time": 36}
        for hour in [8, 12, 17, 22]:
            congestion = self.predictor.predict_congestion(features, hour=hour, dow=0)
            assert 1.0 <= congestion <= 5.0, f"Congestion {congestion} out of [1, 5] at hour {hour}"

    def test_weather_impact_clear(self):
        clear_weather = {"temp": 25, "rain_1h": 0, "wind_speed": 3, "visibility": 10000, "is_night": 0}
        impact = self.predictor.predict_weather_impact(clear_weather)
        assert 1.0 <= impact <= 1.3, "Clear weather should have low impact"

    def test_weather_impact_heavy_rain(self):
        rain_weather = {"temp": 20, "rain_1h": 20, "wind_speed": 10, "visibility": 2000, "is_night": 1}
        impact = self.predictor.predict_weather_impact(rain_weather)
        assert impact > 1.0, "Heavy rain should increase travel time"

    def test_ml_route_returns_valid_result(self):
        G = make_test_graph()
        result = self.predictor.predict_route(G, 1, 3, weather_conditions={})
        assert result.path_nodes[0] == 1
        assert result.path_nodes[-1] == 3
        assert result.total_distance_m > 0


class TestQuantumOptimizer:
    def setup_method(self):
        import sys
        sys.path.insert(0, '/home/claude/route-optimizer/backend')
        from quantum.optimizer import QuantumRouteOptimizer
        self.optimizer = QuantumRouteOptimizer(shots=256, qaoa_reps=2)

    def test_simulated_annealing_small_tsp(self):
        n = 5
        dist_matrix = np.random.uniform(100, 1000, (n, n))
        np.fill_diagonal(dist_matrix, 0)
        tour, dist, _ = self.optimizer._simulated_quantum_annealing(dist_matrix, n)
        assert len(tour) == n
        assert len(set(tour)) == n  # all cities visited
        assert dist > 0

    def test_greedy_tour_fallback(self):
        n = 4
        dist_matrix = np.array([
            [0, 10, 30, 20],
            [10, 0, 15, 25],
            [30, 15, 0, 12],
            [20, 25, 12, 0],
        ], dtype=float)
        tour = self.optimizer._greedy_tour(dist_matrix, n)
        assert len(tour) == n
        assert set(tour) == {0, 1, 2, 3}

    def test_quantum_path_score_is_float(self):
        G = make_test_graph()
        score = self.optimizer._quantum_path_score([1, 2, 3], G)
        assert isinstance(score, float)
        assert score > 0

    def test_distance_matrix_shape(self):
        G = make_test_graph()
        nodes = [1, 2, 3, 4]
        D = self.optimizer._build_distance_matrix(nodes, G)
        assert D.shape == (4, 4)
        assert np.all(np.diag(D) == 0)


class TestVRPConstraints:
    def test_pickup_before_dropoff_valid(self):
        import sys
        sys.path.insert(0, '/home/claude/route-optimizer/backend')
        from utils.vrp_solver import VRPSolver
        from api.models import Stop, LatLng

        loc = LatLng(lat=17.38, lng=78.47)
        stops = [
            Stop(request_id="req_1", stop_type="pickup", location=loc, sequence=0),
            Stop(request_id="req_1", stop_type="dropoff", location=loc, sequence=1),
        ]
        solver = VRPSolver(None, None, None)
        assert solver._is_valid_sequence(stops) is True

    def test_dropoff_before_pickup_invalid(self):
        import sys
        sys.path.insert(0, '/home/claude/route-optimizer/backend')
        from utils.vrp_solver import VRPSolver
        from api.models import Stop, LatLng

        loc = LatLng(lat=17.38, lng=78.47)
        stops = [
            Stop(request_id="req_1", stop_type="dropoff", location=loc, sequence=0),
            Stop(request_id="req_1", stop_type="pickup", location=loc, sequence=1),
        ]
        solver = VRPSolver(None, None, None)
        assert solver._is_valid_sequence(stops) is False


# ── Run ───────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])