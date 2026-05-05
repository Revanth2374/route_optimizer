"""
Graph Manager - Handles OSMnx road network data loading, caching, and queries.
"""

import osmnx as ox
import networkx as nx
import numpy as np
import pickle
import os
from typing import Tuple, Dict, List, Any, Optional
from loguru import logger

from api.models import GraphInfoResponse, TrafficUpdate


class GraphManager:
    """Manages the OSM road network graph."""

    def __init__(self, city: str, dist: int = 5000):
        self.city = city
        self.dist = dist
        self.graph: Optional[nx.MultiDiGraph] = None
        self._traffic_overlay: Dict[Tuple[int, int], float] = {}
        self._cache_path = f"./data/cache/graph_{city.replace(' ', '_').replace(',', '')}_{dist}.pkl"

        # Configure OSMnx
        ox.settings.log_console = False
        ox.settings.use_cache = True
        ox.settings.cache_folder = "./data/cache/osmnx"

    @property
    def node_count(self) -> int:
        return len(self.graph.nodes) if self.graph else 0

    @property
    def edge_count(self) -> int:
        return len(self.graph.edges) if self.graph else 0

    async def initialize(self):
        """Load graph from cache or download from OSM."""
        os.makedirs("./data/cache/osmnx", exist_ok=True)
        os.makedirs("./data/cache", exist_ok=True)

        if os.path.exists(self._cache_path):
            logger.info(f"Loading cached graph from {self._cache_path}")
            with open(self._cache_path, "rb") as f:
                self.graph = pickle.load(f)
        else:
            logger.info(f"Downloading OSM graph for: {self.city} (dist={self.dist}m)")
            try:
                G = ox.graph_from_place(self.city, network_type="drive")
            except Exception:
                # Fallback to point-based if place name fails
                from api.config import settings
                G = ox.graph_from_point(
                    (settings.DEFAULT_LAT, settings.DEFAULT_LNG),
                    dist=self.dist,
                    network_type="drive"
                )

            # Add speed and travel time attributes
            G = ox.add_edge_speeds(G)
            G = ox.add_edge_travel_times(G)
            self.graph = ox.project_graph(G, to_crs="EPSG:4326")

            with open(self._cache_path, "wb") as f:
                pickle.dump(self.graph, f)
            logger.info("Graph cached to disk")

    def get_info(self) -> GraphInfoResponse:
        G = self.graph
        nodes_gdf, edges_gdf = ox.graph_to_gdfs(G)
        bounds = nodes_gdf.total_bounds  # [minx, miny, maxx, maxy]

        avg_length = edges_gdf.get("length", edges_gdf.get("geometry").apply(
            lambda g: g.length if g else 0
        )).mean()

        return GraphInfoResponse(
            city=self.city,
            node_count=self.node_count,
            edge_count=self.edge_count,
            bbox={
                "south": float(bounds[1]),
                "west": float(bounds[0]),
                "north": float(bounds[3]),
                "east": float(bounds[2])
            },
            crs=str(G.graph.get("crs", "EPSG:4326")),
            avg_edge_length_m=float(avg_length)
        )

    def nearest_node(self, lat: float, lng: float) -> Tuple[int, Dict]:
        """Return nearest node ID and its data."""
        node_id = ox.nearest_nodes(self.graph, X=lng, Y=lat)
        node_data = dict(self.graph.nodes[node_id])
        node_data["snap_distance"] = self._haversine(
            lat, lng,
            self.graph.nodes[node_id]["y"],
            self.graph.nodes[node_id]["x"]
        )
        return node_id, node_data

    def nearest_node_id(self, lat: float, lng: float) -> int:
        return ox.nearest_nodes(self.graph, X=lng, Y=lat)

    def path_to_coords(self, nodes: List[int]) -> List[List[float]]:
        """Convert list of node IDs to [[lat, lng], ...] coordinates."""
        coords = []
        for n in nodes:
            data = self.graph.nodes[n]
            coords.append([data["y"], data["x"]])
        return coords

    def sample_nodes(self, limit: int = 100) -> List[Dict]:
        """Return a sample of nodes for map display."""
        nodes = list(self.graph.nodes(data=True))[:limit]
        return [
            {"id": nid, "lat": data.get("y"), "lng": data.get("x")}
            for nid, data in nodes
        ]

    def get_edge_data(self, u: int, v: int) -> Dict:
        """Get edge attributes between two nodes."""
        edges = self.graph.get_edge_data(u, v)
        if not edges:
            return {}
        # Take first edge (multigraph may have parallel edges)
        edge = edges[0]
        traffic_factor = self._traffic_overlay.get((u, v), 1.0)
        return {
            "length": edge.get("length", 0),
            "travel_time": edge.get("travel_time", 0) * traffic_factor,
            "speed_kph": edge.get("speed_kph", 40),
            "highway": edge.get("highway", "residential"),
            "name": edge.get("name", ""),
            "traffic_factor": traffic_factor
        }

    def apply_traffic_updates(self, updates: List[TrafficUpdate]) -> int:
        """Apply traffic congestion factors to edges."""
        affected = 0
        for update in updates:
            u, v = update.edge_id
            if self.graph.has_edge(u, v):
                self._traffic_overlay[(u, v)] = update.congestion_factor
                # Update travel_time attribute
                for key in self.graph[u][v]:
                    base_time = self.graph[u][v][key].get("travel_time", 0)
                    self.graph[u][v][key]["travel_time_adjusted"] = (
                        base_time * update.congestion_factor
                    )
                affected += 1
        return affected

    def get_traffic_overlay(self) -> Dict:
        """Return traffic overlay data for visualization."""
        edges = []
        for (u, v), factor in self._traffic_overlay.items():
            if self.graph.has_edge(u, v):
                u_data = self.graph.nodes[u]
                v_data = self.graph.nodes[v]
                edges.append({
                    "from": [u_data["y"], u_data["x"]],
                    "to": [v_data["y"], v_data["x"]],
                    "congestion_factor": factor,
                    "severity": "high" if factor > 2 else "medium" if factor > 1.5 else "low"
                })

        # Add random simulated traffic for demo
        if not edges:
            edges = self._generate_simulated_traffic()

        return {"edges": edges, "updated_at": "now"}

    def _generate_simulated_traffic(self) -> List[Dict]:
        """Generate simulated traffic for visualization demo."""
        import random
        sample = list(self.graph.edges(data=True))[:50]
        result = []
        for u, v, data in sample:
            if random.random() > 0.6:
                u_data = self.graph.nodes[u]
                v_data = self.graph.nodes[v]
                factor = random.uniform(1.1, 3.5)
                result.append({
                    "from": [u_data["y"], u_data["x"]],
                    "to": [v_data["y"], v_data["x"]],
                    "congestion_factor": factor,
                    "severity": "high" if factor > 2 else "medium" if factor > 1.5 else "low"
                })
        return result

    def subgraph_between(self, nodes: List[int]) -> nx.MultiDiGraph:
        """Extract subgraph relevant to a set of nodes."""
        return self.graph.subgraph(nodes)

    @staticmethod
    def _haversine(lat1, lon1, lat2, lon2) -> float:
        R = 6371000
        phi1, phi2 = np.radians(lat1), np.radians(lat2)
        dphi = np.radians(lat2 - lat1)
        dlambda = np.radians(lon2 - lon1)
        a = np.sin(dphi/2)**2 + np.cos(phi1)*np.cos(phi2)*np.sin(dlambda/2)**2
        return R * 2 * np.arctan2(np.sqrt(a), np.sqrt(1 - a))