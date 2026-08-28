import json
import urllib.request
import urllib.parse
from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
from datetime import datetime, timezone
import logging

from app.core.config import settings
from app.core.redis import redis_client

logger = logging.getLogger(settings.PROJECT_NAME)

# ─── Weather Data Abstraction ──────────────────────────────────────────────

class WeatherData:
    def __init__(
        self,
        temp_c: float,
        rain_probability: float,  # Percentage, 0 to 100
        humidity: int,            # Percentage, 0 to 100
        wind_kph: float,
        condition_en: str,
        condition_bn: str,
        is_suitable_for_harvesting: bool,
        updated_at: str
    ):
        self.temp_c = temp_c
        self.rain_probability = rain_probability
        self.humidity = humidity
        self.wind_kph = wind_kph
        self.condition_en = condition_en
        self.condition_bn = condition_bn
        self.is_suitable_for_harvesting = is_suitable_for_harvesting
        self.updated_at = updated_at

    def to_dict(self) -> Dict[str, Any]:
        return {
            "temp_c": self.temp_c,
            "rain_probability": self.rain_probability,
            "humidity": self.humidity,
            "wind_kph": self.wind_kph,
            "condition_en": self.condition_en,
            "condition_bn": self.condition_bn,
            "is_suitable_for_harvesting": self.is_suitable_for_harvesting,
            "updated_at": self.updated_at
        }


# ─── Provider Interface (Adapter Pattern) ────────────────────────────────────

class WeatherProvider(ABC):
    @abstractmethod
    def fetch_weather(self, lat: float, lon: float) -> WeatherData:
        """Fetch weather data for the given coordinates."""
        pass


# ─── OpenWeatherMap Adapter Implementation ───────────────────────────────────

class OpenWeatherMapAdapter(WeatherProvider):
    def __init__(self, api_key: str):
        self.api_key = api_key

    def _translate_condition(self, condition: str) -> str:
        translations = {
            "clear": "রৌদ্রোজ্জ্বল",
            "clouds": "মেঘলা",
            "rain": "বৃষ্টি",
            "thunderstorm": "বজ্রঝড়",
            "drizzle": "গুঁড়ি গুঁড়ি বৃষ্টি",
            "snow": "তুষারপাত",
            "mist": "কুয়াশা",
            "smoke": "ধোঁয়া",
            "haze": "কুয়াশাচ্ছন্ন",
            "dust": "ধুলাবালি",
            "fog": "ঘন কুয়াশা",
            "sand": "বালুঝড়",
            "ash": "আগ্নেয়গিরির ছাই",
            "squall": "ঝড়ো হাওয়া",
            "tornado": "টর্নেডো"
        }
        return translations.get(condition.lower(), "স্বাভাবিক")

    def fetch_weather(self, lat: float, lon: float) -> WeatherData:
        # We query the 5-day / 3-hour forecast because it includes precipitation probability ('pop')
        url = (
            f"https://api.openweathermap.org/data/2.5/forecast?"
            f"lat={lat}&lon={lon}&appid={self.api_key}&units=metric"
        )
        
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "PolliBondhu-Server"})
            with urllib.request.urlopen(req, timeout=5) as response:
                raw_data = response.read().decode("utf-8")
                data = json.loads(raw_data)

            if "list" not in data or len(data["list"]) == 0:
                raise ValueError("Invalid response structure from weather provider")

            # Extract current segment
            current_forecast = data["list"][0]
            temp = float(current_forecast["main"]["temp"])
            humidity = int(current_forecast["main"]["humidity"])
            wind_speed_ms = float(current_forecast["wind"]["speed"])
            wind_kph = round(wind_speed_ms * 3.6, 2)
            
            # pop (probability of precipitation) range is 0 to 1
            pop = float(current_forecast.get("pop", 0.0))
            rain_probability = round(pop * 100, 2)

            condition_main = current_forecast["weather"][0]["main"]
            condition_desc = current_forecast["weather"][0]["description"]
            
            condition_en = condition_main if condition_main else "Clear"
            condition_bn = self._translate_condition(condition_en)

            # Harvesting suitability guidelines:
            # - Rain probability < 30%
            # - Wind speed < 20 kph
            # - Not a thunderstorm or heavy rain
            is_suitable = (
                rain_probability < 30.0 
                and wind_kph < 20.0 
                and condition_main.lower() not in ["thunderstorm", "tornado", "squall"]
            )

            updated_at = datetime.now(timezone.utc).isoformat()

            return WeatherData(
                temp_c=temp,
                rain_probability=rain_probability,
                humidity=humidity,
                wind_kph=wind_kph,
                condition_en=condition_en,
                condition_bn=condition_bn,
                is_suitable_for_harvesting=is_suitable,
                updated_at=updated_at
            )

        except Exception as e:
            logger.error(f"Failed to fetch weather from OpenWeatherMap API: {str(e)}")
            raise e


# ─── Weather Service Manager ────────────────────────────────────────────────

class WeatherService:
    def __init__(self, provider: WeatherProvider):
        self.provider = provider

    def get_weather(self, union_id: str, lat: float, lon: float) -> Dict[str, Any]:
        cache_key = f"weather:union_{union_id}"
        
        # 1. Attempt to read from cache
        try:
            cached = redis_client.get(cache_key)
            if cached:
                logger.info(f"Weather cache hit for union {union_id}")
                return json.loads(cached)
        except Exception as e:
            logger.warning(f"Failed to read from cache store: {str(e)}")

        # 2. Fetch fresh weather from provider on cache miss
        logger.info(f"Weather cache miss for union {union_id}. Fetching from API.")
        try:
            weather_data = self.provider.fetch_weather(lat, lon)
            result = weather_data.to_dict()
            
            # Save to cache with 3-hour TTL (10800 seconds)
            try:
                redis_client.setex(cache_key, 10800, json.dumps(result))
            except Exception as cache_err:
                logger.warning(f"Failed to write weather to cache store: {str(cache_err)}")
                
            return result
        except Exception as api_err:
            logger.error(f"Weather provider error: {str(api_err)}")
            # Try to return stale cache if available, or fall back to default response
            try:
                cached = redis_client.get(cache_key)
                if cached:
                    # Mark stale data or update timestamp if we want, or just return as is
                    return json.loads(cached)
            except:
                pass
            
            # Safe fallback default response
            return {
                "temp_c": 28.0,
                "rain_probability": 10.0,
                "humidity": 65,
                "wind_kph": 12.0,
                "condition_en": "Clear",
                "condition_bn": "রৌদ্রোজ্জ্বল",
                "is_suitable_for_harvesting": True,
                "updated_at": datetime.now(timezone.utc).isoformat(),
                "is_fallback": True
            }

# Initialize global weather service using the adapter
_provider = OpenWeatherMapAdapter(api_key=settings.OPENWEATHERMAP_API_KEY)
weather_service = WeatherService(provider=_provider)
