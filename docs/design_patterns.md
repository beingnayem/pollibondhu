# Backend Design Patterns

The backend uses six explicit design patterns. They keep external integrations,
certificate generation, event side effects, cache use, and agricultural weather
rules independent and testable.

## 1. Singleton — Redis client

**Problem solved:** Redis connections and the in-memory fallback must be shared
across token blacklisting and weather caching instead of creating a client for
every operation.

**Implementation:** `backend/app/core/redis.py` — `RedisClientSingleton` and
`redis_client`.

```text
RedisClientSingleton
  - _instance
  - _lock
  + get_client()
        |
        v
shared Redis client / InMemoryRedisFallback
```

`get_client()` uses a lock and creates either one configured Redis client or one
safe in-memory fallback.

## 2. Factory Method — weather provider selection

**Problem solved:** WeatherService should not know which external weather
provider class to create.

**Implementation:** `backend/app/patterns/weather_factory.py` —
`WeatherProviderFactory`; `backend/app/patterns/weather_provider.py` —
`OpenWeatherMapAdapter`.

```text
WeatherService --> WeatherProviderFactory.create_provider()
                            |
                            v
                    OpenWeatherMapAdapter
```

The factory reads `WEATHER_PROVIDER`; a new provider can be added without
changing `WeatherService`.

## 3. Strategy — harvest suitability

**Problem solved:** Harvest decisions use changeable rain/wind thresholds and
must support a more conservative policy without rewriting weather retrieval.

**Implementation:** `backend/app/patterns/weather_strategy.py` —
`HarvestSuitabilityStrategy`, `StandardHarvestSuitabilityStrategy`, and
`ConservativeHarvestSuitabilityStrategy`; consumed by
`backend/app/services/weather.py`.

```text
HarvestSuitabilityStrategy
        ^
        +-- StandardHarvestSuitabilityStrategy
        +-- ConservativeHarvestSuitabilityStrategy

WeatherService --> strategy.is_suitable(weather)
```

`HARVEST_SUITABILITY_MODE=conservative` selects stricter thresholds.

## 4. Observer — complaint status events

**Problem solved:** A complaint status change must create a citizen notification
and audit entry without the endpoint tightly coordinating both side effects.

**Implementation:** `backend/app/patterns/domain_events.py` —
`DomainEventPublisher`, `ComplaintStatusChangedEvent`,
`ComplaintNotificationObserver`, and `ComplaintAuditObserver`; published from
`backend/app/api/endpoints/complaints.py`.

```text
Complaint endpoint --> ComplaintStatusChangedEvent
                            |
                            v
                     DomainEventPublisher
                        /              \
                       v                v
          NotificationObserver      AuditObserver
```

New observers can subscribe without changing the complaint transition code.

## 5. Facade — certificate workflow

**Problem solved:** Certificate numbering, QR creation, HTML layout, PDF
rendering, and audit recording are separate concerns, but callers need a simple
certificate API.

**Implementation:** `backend/app/patterns/certificate_facade.py` —
`CertificateFacade`; compatibility helpers in `backend/app/utils/certificate.py`.

```text
Certificate endpoint --> CertificateFacade
                           |       |       \
                           v       v        v
                     Certificate  QR/PDF  Audit log
```

The facade exposes `issue_certificate`, `render_certificate_html`,
`render_certificate_pdf`, `certificate_qr_png`, and `certificate_verify_url`.

## 6. Adapter — OpenWeatherMap normalization

**Problem solved:** The rest of the application must not depend on the raw
OpenWeatherMap response structure.

**Implementation:** `backend/app/patterns/weather_provider.py` —
`WeatherProvider`, `WeatherData`, and `OpenWeatherMapAdapter`.

```text
WeatherProvider (interface)
          ^
          |
OpenWeatherMapAdapter --> OpenWeatherMap HTTP response
          |
          v
      WeatherData
```

The adapter maps provider JSON into the project-owned `WeatherData` object,
including Bangla condition labels and normalized wind/rain values.

## Test coverage of patterns

`backend/tests/test_design_patterns.py`,
`test_certificate_facade_unit.py`, and `test_weather_adapter_unit.py` cover the
patterns with mocked dependencies. See [Backend testing and coverage](testing.md)
for the command and coverage gate.
