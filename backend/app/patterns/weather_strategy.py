from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any, Mapping

from app.core.config import settings


class HarvestSuitabilityStrategy(ABC):
    @abstractmethod
    def is_suitable(self, weather: Mapping[str, Any]) -> bool:
        raise NotImplementedError


class StandardHarvestSuitabilityStrategy(HarvestSuitabilityStrategy):
    max_rain_probability = 30.0
    max_wind_kph = 20.0
    blocked_conditions = {"thunderstorm", "tornado", "squall"}

    def is_suitable(self, weather: Mapping[str, Any]) -> bool:
        rain_probability = float(weather.get("rain_probability", 0.0))
        wind_kph = float(weather.get("wind_kph", 0.0))
        condition = str(weather.get("condition_en", "clear")).lower()
        return (
            rain_probability < self.max_rain_probability
            and wind_kph < self.max_wind_kph
            and condition not in self.blocked_conditions
        )


class ConservativeHarvestSuitabilityStrategy(StandardHarvestSuitabilityStrategy):
    max_rain_probability = 20.0
    max_wind_kph = 15.0


def create_harvest_suitability_strategy(mode: str | None = None) -> HarvestSuitabilityStrategy:
    selected_mode = (mode or settings.HARVEST_SUITABILITY_MODE or "standard").lower()
    if selected_mode in {"conservative", "strict"}:
        return ConservativeHarvestSuitabilityStrategy()
    return StandardHarvestSuitabilityStrategy()
