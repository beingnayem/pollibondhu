from __future__ import annotations

import json
import logging
import urllib.request
from abc import ABC, abstractmethod
from dataclasses import dataclass, asdict
from datetime import datetime, timezone
from typing import Any, Dict

from app.core.config import settings

logger = logging.getLogger(settings.PROJECT_NAME)


@dataclass(frozen=True)
class WeatherData:
    temp_c: float
    rain_probability: float
    humidity: int
    wind_kph: float
    condition_en: str
    condition_bn: str
    is_suitable_for_harvesting: bool
    updated_at: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


class WeatherProvider(ABC):
    @abstractmethod
    def fetch_weather(self, lat: float, lon: float) -> WeatherData:
        raise NotImplementedError


class OpenWeatherMapAdapter(WeatherProvider):
    """Adapter that normalises OpenWeatherMap's forecast payload into WeatherData."""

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
            "tornado": "টর্নেডো",
        }
        return translations.get(condition.lower(), "স্বাভাবিক")

    def fetch_weather(self, lat: float, lon: float) -> WeatherData:
        url = (
            "https://api.openweathermap.org/data/2.5/forecast?"
            f"lat={lat}&lon={lon}&appid={self.api_key}&units=metric"
        )

        try:
            request = urllib.request.Request(url, headers={"User-Agent": "PolliBondhu-Server"})
            with urllib.request.urlopen(request, timeout=5) as response:
                data = json.loads(response.read().decode("utf-8"))

            if "list" not in data or not data["list"]:
                raise ValueError("Invalid response structure from weather provider")

            current_forecast = data["list"][0]
            temp = float(current_forecast["main"]["temp"])
            humidity = int(current_forecast["main"]["humidity"])
            wind_speed_ms = float(current_forecast["wind"]["speed"])
            wind_kph = round(wind_speed_ms * 3.6, 2)
            rain_probability = round(float(current_forecast.get("pop", 0.0)) * 100, 2)

            condition_main = current_forecast["weather"][0]["main"]
            condition_en = condition_main if condition_main else "Clear"
            condition_bn = self._translate_condition(condition_en)

            updated_at = datetime.now(timezone.utc).isoformat()

            return WeatherData(
                temp_c=temp,
                rain_probability=rain_probability,
                humidity=humidity,
                wind_kph=wind_kph,
                condition_en=condition_en,
                condition_bn=condition_bn,
                is_suitable_for_harvesting=False,
                updated_at=updated_at,
            )
        except Exception as exc:
            logger.error("Failed to fetch weather from OpenWeatherMap API: %s", exc)
            raise
