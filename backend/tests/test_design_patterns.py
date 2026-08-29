from app.core.redis import RedisClientSingleton
from app.patterns.certificate_facade import certificate_facade
from app.patterns.domain_events import (
    ComplaintStatusChangedEvent,
    DomainEventPublisher,
)
from app.patterns.weather_factory import WeatherProviderFactory
from app.patterns.weather_provider import OpenWeatherMapAdapter
from app.patterns.weather_strategy import (
    ConservativeHarvestSuitabilityStrategy,
    StandardHarvestSuitabilityStrategy,
    create_harvest_suitability_strategy,
)


def test_singleton_returns_same_redis_client_instance():
    first = RedisClientSingleton.get_client()
    second = RedisClientSingleton.get_client()

    assert first is second


def test_factory_returns_openweathermap_adapter():
    provider = WeatherProviderFactory.create_provider("openweathermap")

    assert isinstance(provider, OpenWeatherMapAdapter)


def test_adapter_translates_provider_condition_to_local_bangla_value():
    provider = OpenWeatherMapAdapter(api_key="test-key")

    assert provider._translate_condition("Rain") == "বৃষ্টি"


def test_strategy_switches_harvest_thresholds():
    standard = create_harvest_suitability_strategy("standard")
    conservative = create_harvest_suitability_strategy("conservative")

    assert isinstance(standard, StandardHarvestSuitabilityStrategy)
    assert isinstance(conservative, ConservativeHarvestSuitabilityStrategy)
    assert standard.is_suitable(
        {
            "rain_probability": 10,
            "wind_kph": 10,
            "condition_en": "Clear",
        }
    )
    assert not conservative.is_suitable(
        {
            "rain_probability": 25,
            "wind_kph": 10,
            "condition_en": "Clear",
        }
    )


def test_observer_notifies_custom_subscriber():
    received = []

    class DummyObserver:
        def update(self, event):
            received.append(event.new_status)

    publisher = DomainEventPublisher(observers=[DummyObserver()])
    publisher.notify(
        ComplaintStatusChangedEvent(
            db=None,  # type: ignore[arg-type]
            complaint=type("ComplaintStub", (), {"citizen_id": None})(),
            actor=type("UserStub", (), {})(),
            previous_status="SUBMITTED",
            new_status="RESOLVED",
            notes=None,
        )
    )

    assert received == ["RESOLVED"]


def test_facade_formats_templates():
    rendered = certificate_facade.safe_format(
        "Hello {name}, your token is {token}",
        {"name": "Alice", "token": "ABC123"},
    )

    assert rendered == "Hello Alice, your token is ABC123"
