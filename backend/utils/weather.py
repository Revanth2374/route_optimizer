"""Weather Service - fetches conditions affecting route planning."""

import httpx
from typing import Dict, Optional
from datetime import datetime
from loguru import logger

from api.config import settings


class WeatherService:
    """Fetches weather data from OpenWeatherMap API."""

    async def get_conditions(self, lat: float, lng: float) -> Dict:
        """Fetch current weather conditions for routing adjustments."""
        if not settings.OPENWEATHER_API_KEY:
            return self._simulated_conditions(lat, lng)

        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(
                    f"{settings.OPENWEATHER_BASE_URL}/weather",
                    params={
                        "lat": lat,
                        "lon": lng,
                        "appid": settings.OPENWEATHER_API_KEY,
                        "units": "metric"
                    }
                )
                resp.raise_for_status()
                data = resp.json()
                return self._parse_response(data)
        except Exception as e:
            logger.warning(f"Weather API error: {e}, using simulated data")
            return self._simulated_conditions(lat, lng)

    def _parse_response(self, data: Dict) -> Dict:
        now = datetime.utcnow()
        sunrise = data.get("sys", {}).get("sunrise", 0)
        sunset = data.get("sys", {}).get("sunset", 0)
        
        return {
            "temp": data.get("main", {}).get("temp", 25),
            "feels_like": data.get("main", {}).get("feels_like", 25),
            "humidity": data.get("main", {}).get("humidity", 60),
            "wind_speed": data.get("wind", {}).get("speed", 0),
            "wind_deg": data.get("wind", {}).get("deg", 0),
            "visibility": data.get("visibility", 10000),
            "rain_1h": data.get("rain", {}).get("1h", 0),
            "snow_1h": data.get("snow", {}).get("1h", 0),
            "weather_main": data.get("weather", [{}])[0].get("main", "Clear"),
            "weather_desc": data.get("weather", [{}])[0].get("description", "clear sky"),
            "is_night": int(now.timestamp() > sunset or now.timestamp() < sunrise),
            "icon": data.get("weather", [{}])[0].get("icon", "01d"),
            "source": "openweathermap"
        }

    def _simulated_conditions(self, lat: float, lng: float) -> Dict:
        """Generate realistic simulated weather for demo."""
        import random
        hour = datetime.now().hour
        
        # Simulate Hyderabad-like conditions
        base_temp = 28 + random.uniform(-5, 5)
        scenarios = [
            {"weather_main": "Clear", "rain_1h": 0, "visibility": 10000, "wind_speed": 3},
            {"weather_main": "Clouds", "rain_1h": 0, "visibility": 8000, "wind_speed": 5},
            {"weather_main": "Rain", "rain_1h": 5, "visibility": 4000, "wind_speed": 8},
            {"weather_main": "Thunderstorm", "rain_1h": 15, "visibility": 1500, "wind_speed": 12},
        ]
        # Weight toward clear weather
        scenario = random.choices(scenarios, weights=[0.5, 0.3, 0.15, 0.05])[0]
        
        return {
            "temp": base_temp,
            "feels_like": base_temp - 2,
            "humidity": random.randint(40, 90),
            "wind_speed": scenario["wind_speed"],
            "wind_deg": random.randint(0, 360),
            "visibility": scenario["visibility"],
            "rain_1h": scenario["rain_1h"],
            "snow_1h": 0,
            "weather_main": scenario["weather_main"],
            "weather_desc": scenario["weather_main"].lower(),
            "is_night": int(hour < 6 or hour > 20),
            "icon": "01d" if scenario["weather_main"] == "Clear" else "10d",
            "source": "simulated"
        }