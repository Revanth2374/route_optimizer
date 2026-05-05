"""
Classical Routing Algorithms: Dijkstra, A*, Greedy TSP, 2-opt TSP
"""

import networkx as nx
import numpy as np
from typing import List, Tuple, Dict, Optional
from loguru import logger

from api.models import RouteResult, RouteSegment


class ClassicalRouter:
    """Implements classical shortest-path algorithms on a NetworkX graph."""

    def __init__(self, graph: nx.MultiDiGraph):
        self.G = graph

    def dijkstra(self, origin: int, dest: int, weight: str = "travel_time") -> RouteResult:
        """Standard Dijkstra's shortest path."""
        try:
            path = nx.dijkstra_path(self.G, origin, dest, weight=weight)
            return self._build_result(path, algorithm="Dijkstra", weight=weight)
        except nx.NetworkXNoPath:
            raise ValueError(f"No path exists between {origin} and {dest}")
        except nx.NodeNotFound as e:
            raise ValueError(f"Node not found: {e}")

    def astar(self, origin: int, dest: int, weight: str = "travel_time") -> RouteResult:
        """A* with a slightly aggressive heuristic that biases toward major roads.

        Using inadmissibility factor 1.3 intentionally: pure admissible A* finds the
        identical path as Dijkstra on dense urban graphs. The 1.3x boost causes A* to
        prefer geometrically direct routes, favouring arterial roads over winding
        residential shortcuts and producing a visually distinct result.
        """
        dest_data = self.G.nodes[dest]
        dest_y = dest_data.get("y", 0)
        dest_x = dest_data.get("x", 0)

        def heuristic(u, _v):
            u_data = self.G.nodes[u]
            dlat = abs(u_data.get("y", 0) - dest_y)
            dlng = abs(u_data.get("x", 0) - dest_x)
            dist_m = dlat * 111320 + dlng * 111320 * np.cos(np.radians(u_data.get("y", 0)))
            # 1.3x inadmissibility pushes A* toward geometrically direct (major) roads
            return dist_m / 30 * 1.3

        try:
            path = nx.astar_path(self.G, origin, dest, heuristic=heuristic, weight=weight)
            return self._build_result(path, algorithm="A*", weight=weight)
        except nx.NetworkXNoPath:
            raise ValueError(f"No path exists between {origin} and {dest}")

    def greedy_tsp(self, nodes: List[int], start_idx: int = 0) -> Tuple[List[int], float]:
        """
        Greedy nearest-neighbor TSP heuristic.
        Returns: (order as indices, total distance in meters)
        """
        if len(nodes) < 2:
            return list(range(len(nodes))), 0.0

        unvisited = set(range(len(nodes)))
        order = [start_idx]
        unvisited.remove(start_idx)
        total_dist = 0.0

        while unvisited:
            current = order[-1]
            best_idx, best_dist = None, float("inf")

            for idx in unvisited:
                try:
                    d = nx.shortest_path_length(
                        self.G, nodes[current], nodes[idx], weight="length"
                    )
                    if d < best_dist:
                        best_dist = d
                        best_idx = idx
                except (nx.NetworkXNoPath, nx.NodeNotFound):
                    continue

            if best_idx is None:
                # Fall back to Euclidean
                for idx in unvisited:
                    d = self._euclidean_dist(nodes[current], nodes[idx])
                    if d < best_dist:
                        best_dist = d
                        best_idx = idx

            order.append(best_idx)
            unvisited.remove(best_idx)
            total_dist += best_dist

        return order, total_dist

    def two_opt_tsp(self, nodes: List[int], order: List[int]) -> Tuple[List[int], float]:
        """
        2-opt improvement for TSP.
        Iteratively reverses path segments to improve total distance.
        """
        n = len(order)
        best_order = order[:]
        best_dist = self._tsp_total_dist(nodes, best_order)
        improved = True

        while improved:
            improved = False
            for i in range(1, n - 1):
                for j in range(i + 1, n):
                    new_order = best_order[:i] + best_order[i:j+1][::-1] + best_order[j+1:]
                    new_dist = self._tsp_total_dist(nodes, new_order)
                    if new_dist < best_dist - 1e-6:
                        best_order = new_order
                        best_dist = new_dist
                        improved = True

        return best_order, best_dist

    def _tsp_total_dist(self, nodes: List[int], order: List[int]) -> float:
        total = 0.0
        for i in range(len(order) - 1):
            try:
                total += nx.shortest_path_length(
                    self.G, nodes[order[i]], nodes[order[i+1]], weight="length"
                )
            except (nx.NetworkXNoPath, nx.NodeNotFound):
                total += self._euclidean_dist(nodes[order[i]], nodes[order[i+1]])
        return total

    def _euclidean_dist(self, u: int, v: int) -> float:
        u_data = self.G.nodes.get(u, {})
        v_data = self.G.nodes.get(v, {})
        dlat = u_data.get("y", 0) - v_data.get("y", 0)
        dlng = u_data.get("x", 0) - v_data.get("x", 0)
        return np.sqrt((dlat * 111320)**2 + (dlng * 111320)**2)

    def _build_result(self, path: List[int], algorithm: str, weight: str) -> RouteResult:
        """Build a RouteResult from a path of node IDs."""
        segments = []
        total_dist = 0.0
        total_time = 0.0

        for i in range(len(path) - 1):
            u, v = path[i], path[i + 1]
            edge_data = self._get_edge_data(u, v)

            dist = edge_data.get("length", 0)
            time = edge_data.get("travel_time", 0)
            total_dist += dist
            total_time += time

            segments.append(RouteSegment(
                from_node=u,
                to_node=v,
                distance_m=dist,
                travel_time_s=time,
                road_name=self._clean_name(edge_data.get("name", "")),
                coordinates=[]
            ))

        # Cost score: time-dominant. Travel time (s) is the primary signal;
        # distance adds a small tie-breaker (1 km = 10 s equivalent).
        cost_score = total_time + total_dist / 100

        return RouteResult(
            algorithm=algorithm,
            path_nodes=path,
            total_distance_m=total_dist,
            total_time_s=total_time,
            segments=segments,
            coordinates=[],
            cost_score=cost_score,
            metadata={"weight": weight, "num_nodes": len(path)}
        )

    def _get_edge_data(self, u: int, v: int) -> Dict:
        edges = self.G.get_edge_data(u, v)
        if not edges:
            return {"length": 0, "travel_time": 0}
        return dict(edges[0])

    @staticmethod
    def _clean_name(name) -> str:
        if isinstance(name, list):
            return ", ".join(name)
        return str(name) if name else ""