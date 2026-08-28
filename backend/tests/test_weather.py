import pytest
import uuid
from fastapi.testclient import TestClient
from app.main import app
from app.services.weather import WeatherProvider, WeatherData, WeatherService
from app.api.deps import get_current_active_user
from app.models.user import User

client = TestClient(app)

# ─── Mock Weather Provider for tests ──────────────────────────────────────────

class DummyWeatherProvider(WeatherProvider):
    def __init__(self, should_fail=False):
        self.should_fail = should_fail

    def fetch_weather(self, lat: float, lon: float) -> WeatherData:
        if self.should_fail:
            raise Exception("API Connection Failed")
        return WeatherData(
            temp_c=25.5,
            rain_probability=15.0,
            humidity=60,
            wind_kph=10.0,
            condition_en="Clouds",
            condition_bn="মেঘলা",
            is_suitable_for_harvesting=True,
            updated_at="2026-08-27T21:48:00Z"
        )


def register_and_login(phone: str):
    payload = {
        "phone": phone,
        "password": "securepassword123",
        "full_name_en": "Citizen Tester",
        "full_name_bn": "টেস্টার সিটিজেন",
        "nid": "3000000001",
        "date_of_birth": "1990-05-15",
        "ward_number": 1,
        "village": "Test Village"
    }
    client.post("/api/v1/auth/register", json=payload)
    login_resp = client.post("/api/v1/auth/login", json={"phone": phone, "password": "securepassword123"})
    return {"Authorization": f"Bearer {login_resp.json()['access_token']}"}


def test_weather_provider_adapter_and_service():
    # Verify WeatherData abstraction structures
    wd = WeatherData(
        temp_c=30.0,
        rain_probability=45.0,
        humidity=70,
        wind_kph=25.0,
        condition_en="Rain",
        condition_bn="বৃষ্টি",
        is_suitable_for_harvesting=False,
        updated_at="2026-08-27T21:48:00Z"
    )
    d = wd.to_dict()
    assert d["temp_c"] == 30.0
    assert d["rain_probability"] == 45.0
    assert d["humidity"] == 70
    assert d["wind_kph"] == 25.0
    assert d["condition_en"] == "Rain"
    assert d["condition_bn"] == "বৃষ্টি"
    assert d["is_suitable_for_harvesting"] is False
    assert d["updated_at"] == "2026-08-27T21:48:00Z"

    # Test WeatherService with Mock Provider (using unique union_id to bypass cache)
    dummy = DummyWeatherProvider()
    srv = WeatherService(provider=dummy)
    union_id = f"test_{uuid.uuid4().hex}"
    res = srv.get_weather(union_id=union_id, lat=24.5152, lon=91.3189)
    assert res["temp_c"] == 25.5
    assert res["humidity"] == 60
    assert res["is_suitable_for_harvesting"] is True
    assert res["updated_at"] == "2026-08-27T21:48:00Z"

    # Test WeatherService with failing Provider (falls back to default safe state)
    failing_dummy = DummyWeatherProvider(should_fail=True)
    srv_failing = WeatherService(provider=failing_dummy)
    union_id_failing = f"failing_{uuid.uuid4().hex}"
    res_fallback = srv_failing.get_weather(union_id=union_id_failing, lat=24.5152, lon=91.3189)
    assert res_fallback["temp_c"] == 28.0
    assert res_fallback["humidity"] == 65
    assert res_fallback["is_fallback"] is True


def test_weather_endpoint_requires_auth(setup_database):
    # GET /api/v1/weather should return 401 without auth headers
    response = client.get("/api/v1/weather")
    assert response.status_code == 401


def test_weather_endpoint_success(setup_database):
    # Login and query
    headers = register_and_login("01599999999")
    
    # We override the global weather service's provider under test to mock API dependency
    from app.services.weather import weather_service
    original_provider = weather_service.provider
    weather_service.provider = DummyWeatherProvider()
    
    try:
        response = client.get("/api/v1/weather", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "temp_c" in data
        assert "rain_probability" in data
        assert "humidity" in data
        assert "wind_kph" in data
        assert "condition_en" in data
        assert "condition_bn" in data
        assert "is_suitable_for_harvesting" in data
        assert "updated_at" in data
    finally:
        weather_service.provider = original_provider
