"""Application configuration via environment variables."""

from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    DEBUG: bool = True
    LOG_LEVEL: str = "info"

    # Weather API
    OPENWEATHER_API_KEY: str = ""
    OPENWEATHER_BASE_URL: str = "https://api.openweathermap.org/data/2.5"

    # Redis
    REDIS_URL: str = "redis://localhost:6379"
    CACHE_TTL: int = 300

    # Map defaults
    DEFAULT_CITY: str = "Hyderabad, India"
    DEFAULT_LAT: float = 17.3850
    DEFAULT_LNG: float = 78.4867
    DEFAULT_GRAPH_DIST: int = 5000

    # ML
    MODEL_DIR: str = "./ml/models"
    TRAFFIC_MODEL_PATH: str = "./ml/models/traffic_xgb.joblib"
    WEATHER_MODEL_PATH: str = "./ml/models/weather_rf.joblib"

    # Quantum
    QUANTUM_BACKEND: str = "aer_simulator"
    QUANTUM_SHOTS: int = 1024
    QAOA_REPS: int = 3
    MAX_TSP_NODES: int = 10

    # Vehicle
    DEFAULT_VEHICLE_CAPACITY: int = 4
    MAX_VEHICLES: int = 10

    # CORS
    ALLOWED_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:5173"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()