import json
from unittest.mock import MagicMock, patch

import pytest

from app.patterns.weather_provider import OpenWeatherMapAdapter


def test_openweathermap_adapter_normalizes_external_payload_without_network_access():
    payload = {
        "list": [{
            "main": {"temp": 26.5, "humidity": 72},
            "wind": {"speed": 5},
            "pop": 0.35,
            "weather": [{"main": "Rain"}],
        }]
    }
    response = MagicMock()
    response.read.return_value = json.dumps(payload).encode()
    context = MagicMock()
    context.__enter__.return_value = response

    with patch("app.patterns.weather_provider.urllib.request.urlopen", return_value=context) as urlopen:
        weather = OpenWeatherMapAdapter("test-key").fetch_weather(24.0, 90.0)

    assert weather.temp_c == 26.5
    assert weather.rain_probability == 35.0
    assert weather.wind_kph == 18.0
    assert weather.condition_bn == "বৃষ্টি"
    urlopen.assert_called_once()


def test_openweathermap_adapter_rejects_invalid_provider_payload():
    response = MagicMock()
    response.read.return_value = b'{"list": []}'
    context = MagicMock()
    context.__enter__.return_value = response

    with patch("app.patterns.weather_provider.urllib.request.urlopen", return_value=context):
        with pytest.raises(ValueError, match="Invalid response structure"):
            OpenWeatherMapAdapter("test-key").fetch_weather(24.0, 90.0)
