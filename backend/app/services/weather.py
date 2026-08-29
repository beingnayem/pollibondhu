from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from typing import Any, Dict

from app.core.config import settings
from app.core.redis import redis_client
from app.patterns.weather_factory import WeatherProviderFactory
from app.patterns.weather_provider import WeatherData, WeatherProvider
from app.patterns.weather_strategy import create_harvest_suitability_strategy

logger = logging.getLogger(settings.PROJECT_NAME)


class WeatherService:
    def __init__(self, provider=None, suitability_strategy=None):
        self.provider = provider or WeatherProviderFactory.create_provider()
        self.suitability_strategy = suitability_strategy or create_harvest_suitability_strategy()

    def get_weather(self, union_id: str, lat: float, lon: float) -> Dict[str, Any]:
        cache_key = f"weather:union_{union_id}"

        try:
            cached = redis_client.get(cache_key)
            if cached:
                logger.info("Weather cache hit for union %s", union_id)
                return json.loads(cached)
        except Exception as exc:
            logger.warning("Failed to read from cache store: %s", exc)

        logger.info("Weather cache miss for union %s. Fetching from API.", union_id)
        try:
            weather_data = self.provider.fetch_weather(lat, lon)
            result = weather_data.to_dict()
            result["is_suitable_for_harvesting"] = self.suitability_strategy.is_suitable(result)

            try:
                redis_client.setex(cache_key, 10800, json.dumps(result))
            except Exception as cache_err:
                logger.warning("Failed to write weather to cache store: %s", cache_err)

            return result
        except Exception as api_err:
            logger.error("Weather provider error: %s", api_err)
            try:
                cached = redis_client.get(cache_key)
                if cached:
                    return json.loads(cached)
            except Exception:
                pass

            fallback = {
                "temp_c": 28.0,
                "rain_probability": 10.0,
                "humidity": 65,
                "wind_kph": 12.0,
                "condition_en": "Clear",
                "condition_bn": "রৌদ্রোজ্জ্বল",
                "updated_at": datetime.now(timezone.utc).isoformat(),
                "is_fallback": True,
            }
            fallback["is_suitable_for_harvesting"] = self.suitability_strategy.is_suitable(fallback)
            return fallback


weather_service = WeatherService()
