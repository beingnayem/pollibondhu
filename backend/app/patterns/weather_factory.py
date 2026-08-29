from __future__ import annotations

from app.core.config import settings
from app.patterns.weather_provider import OpenWeatherMapAdapter, WeatherProvider


class WeatherProviderFactory:
    """Factory Method for selecting the active weather provider."""

    @staticmethod
    def create_provider(provider_name: str | None = None) -> WeatherProvider:
        provider = (provider_name or settings.WEATHER_PROVIDER or "openweathermap").lower()

        if provider in {"openweathermap", "open_weather_map", "owm"}:
            return OpenWeatherMapAdapter(api_key=settings.OPENWEATHERMAP_API_KEY or "")

        raise ValueError(f"Unsupported weather provider: {provider_name or provider}")
