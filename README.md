<p align="center">
  <img src="frontend/public/furfuri_nagar.png" width="128" alt="Furfuri Nagar Union Parishad logo">
</p>

# Furfuri Nagar Union Parishad

Furfuri Nagar Union Parishad is a full-stack digital Union Parishad management
platform for citizens, officers, and administrators. PolliBondhu remains the
internal project name; the product name shown to users is **Furfuri Nagar Union
Parishad**.

## What is implemented

- Citizen registration, authentication, profile editing, and role-based routing.
- Dynamic service forms, application tracking, payment submission/verification,
  status history, and PDF certificate download.
- Certificate QR verification, Furfuri Nagar branding, signatures, watermark,
  and print-safe premium styling.
- Admin workspaces for users/staff, services, applications, payments,
  announcements, complaints, agriculture, appointments, directories, events,
  surveys, projects, analytics, and audit logs.
- Community Shomaj posts, notifications, emergency contacts, crops, NGOs, and
  weather support.

## Design Patterns

The backend now uses several explicit software design patterns to keep the code
base modular and easier to extend. Each pattern below lists the problem it
solves, the main files/classes involved, and a simple UML-style sketch.

### 1. Singleton

**Problem solved:** the application should create and reuse one shared Redis
client instance across cache, token blacklist, and weather caching use cases.

**Files/classes involved:**

- `backend/app/core/redis.py`
- `RedisClientSingleton`
- `redis_client`
- Used by `backend/app/services/weather.py` and authentication cache helpers

**UML sketch:**

```text
RedisClientSingleton
  - _instance
  - _lock
  + get_client()
        |
        v
  redis_client (shared client or fallback)
```

**Structure:** `RedisClientSingleton.get_client()` creates the Redis connection
once, caches it, and returns the same object for all callers. If Redis is not
available, the same singleton also returns the in-memory fallback.

### 2. Factory Method

**Problem solved:** the weather module should choose the active provider without
hard-coding a concrete class throughout the application.

**Files/classes involved:**

- `backend/app/patterns/weather_factory.py`
- `WeatherProviderFactory`
- `backend/app/patterns/weather_provider.py`
- `OpenWeatherMapAdapter`
- `backend/app/services/weather.py`

**UML sketch:**

```text
WeatherProviderFactory
  + create_provider()
          |
          +--> OpenWeatherMapAdapter
```

**Structure:** `WeatherProviderFactory.create_provider()` hides the provider
selection logic. Today it returns `OpenWeatherMapAdapter`, but the service layer
only depends on the factory and provider interface, so additional providers can
be added later without changing the caller.

### 3. Strategy

**Problem solved:** harvesting suitability rules should be swappable without
rewriting the weather service.

**Files/classes involved:**

- `backend/app/patterns/weather_strategy.py`
- `HarvestSuitabilityStrategy`
- `StandardHarvestSuitabilityStrategy`
- `ConservativeHarvestSuitabilityStrategy`
- `backend/app/services/weather.py`

**UML sketch:**

```text
HarvestSuitabilityStrategy
  ^
  +-- StandardHarvestSuitabilityStrategy
  +-- ConservativeHarvestSuitabilityStrategy

WeatherService
  - suitability_strategy
  + get_weather()
```

**Structure:** `WeatherService` asks the selected strategy whether a weather
payload is safe for harvesting. The default strategy is standard, and a stricter
mode is available through configuration.

### 4. Observer

**Problem solved:** complaint updates need to trigger multiple side effects
without making the endpoint manually coordinate every dependency.

**Files/classes involved:**

- `backend/app/patterns/domain_events.py`
- `DomainEventPublisher`
- `ComplaintStatusChangedEvent`
- `ComplaintNotificationObserver`
- `ComplaintAuditObserver`
- `backend/app/api/endpoints/complaints.py`

**UML sketch:**

```text
ComplaintStatusChangedEvent
        |
        v
DomainEventPublisher
   |               |
   v               v
NotificationObserver  AuditObserver
```

**Structure:** the complaints endpoint publishes one domain event. The
notification observer creates the citizen notification, and the audit observer
records the immutable log entry.

### 5. Facade

**Problem solved:** certificate generation, QR rendering, HTML rendering, and
audit logging are each small concerns, but the application needs one simple API
to issue and render certificates.

**Files/classes involved:**

- `backend/app/patterns/certificate_facade.py`
- `CertificateFacade`
- `backend/app/utils/certificate.py`
- `backend/app/api/endpoints/certificates.py`

**UML sketch:**

```text
CertificateFacade
  + issue_certificate()
  + render_certificate_html()
  + certificate_qr_png()
  + certificate_verify_url()
        |
        +--> Certificate
        +--> qrcode
        +--> record_audit
```

**Structure:** the facade bundles the certificate workflow behind one clean
interface. The existing utility functions now delegate to the facade so the API
surface stays stable.

### 6. Adapter

**Problem solved:** the application should speak in its own weather data format
instead of depending on OpenWeatherMap's raw response structure.

**Files/classes involved:**

- `backend/app/patterns/weather_provider.py`
- `WeatherProvider`
- `OpenWeatherMapAdapter`

**UML sketch:**

```text
WeatherProvider <interface>
        ^
        |
OpenWeatherMapAdapter  ---->  OpenWeatherMap API
```

**Structure:** the adapter converts OpenWeatherMap's response into the local
`WeatherData` model so the rest of the application can stay provider-agnostic.

The implementations are covered by focused tests in
`backend/tests/test_design_patterns.py`. Run them from `backend/` with:

```bash
pytest tests/test_design_patterns.py
```

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, React Router, TanStack Query |
| Backend | FastAPI, SQLAlchemy, Alembic, Pydantic |
| Data | PostgreSQL; Supabase transaction pooler for hosted production |
| Cache | Redis/Render Key Value for token revocation and cache support |
| Delivery | Docker, Nginx, Render Blueprint |

## Run locally

Local development starts an isolated PostgreSQL database:

```bash
docker compose -f docker-compose.yml up -d --build
```

Open `http://localhost`. Stop it with:

```bash
docker compose -f docker-compose.yml down
```

## Demo accounts

The seeded demo environment includes the following accounts. All use the same
password: `FurfuriDemo@2026!`.

| Role | Phone number |
| --- | --- |
| Super Admin | `01700000001` |
| Union Admin | `01700000002` |
| Service Officer | `01700000003` |
| Agriculture Officer | `01700000004` |
| Moderator | `01700000005` |
| Content Manager | `01700000006` |
| Citizen | `01700000007` |

These are demonstration accounts only. Change or remove them before making a
production deployment publicly available.

## Run against Supabase

Set the Supabase transaction-pooler URL in the ignored `backend/.env`, then:

```bash
docker compose -f docker-compose.production.yml up -d --build
```

Verify the connection:

```bash
docker compose -f docker-compose.production.yml exec backend python scripts/check_database_connection.py
```

Stop this stack with:

```bash
docker compose -f docker-compose.production.yml down
```

Run migrations only when required:

```bash
docker compose -f docker-compose.production.yml exec backend alembic upgrade head
```

## Environment and security

Copy `backend/.env.example` for local reference only; do not commit
`backend/.env`. Production needs `DATABASE_URL`, a strong `SECRET_KEY`, HTTPS
`FRONTEND_URL`, and explicit `BACKEND_CORS_ORIGINS`. URL-encode special
characters in PostgreSQL passwords. Rotate any credential that was shared
outside your password manager.

Set `PUBLIC_APP_URL` to the public HTTPS domain used by certificate QR codes;
locally it defaults to `http://localhost`.

## Certificate QR codes

QR images are generated on demand and are not written to local or persistent
storage. Issued-certificate previews load a scannable image from
`/api/v1/certificates/{certificate_id}/qr`; the certificate HTML is rendered
server-side and downloaded as a PDF with the same verification QR code. Both point to
`PUBLIC_APP_URL/verify-certificate?token=…`.

The PDF embeds bundled Noto Sans Bengali and Caveat fonts so Bangla content and
handwritten authority signatures render consistently on local Docker and Render.

## Deployment

Render is configured through [render.yaml](render.yaml). It builds
[Dockerfile.render](Dockerfile.render), runs Alembic migrations before deploy,
serves the React bundle with Nginx, proxies `/api`, attaches persistent upload
storage, and uses a managed Key Value cache. See
[Render deployment](docs/render_deployment.md).

## Documentation

- [Project description](PROJECT_DESCRIPTION.md)
- [System requirements](docs/SRS.md)
- [Architecture](docs/architecture.md)
- [Roles and permissions](docs/roles_permissions.md)
- [Database entities](docs/database_entities.md) and [ERD](docs/erd.md)
- [User journeys](docs/user_journeys.md)
- [Domain modules](docs/domain_modules.md)
- [Design tokens](docs/design_tokens.md), [visual direction](docs/visual_direction.md), and [UX standards](docs/ux_standards.md)
- [Localization and responsive UI](docs/localization.md)
- [Architecture decisions](docs/adr.md) and [database review](docs/database_review.md)
- [Backend testing and coverage](docs/testing.md)
- [Backend design patterns](docs/design_patterns.md)

## Verification

The API health endpoint is `/api/v1/health`. A healthy deployment reports the
backend, PostgreSQL database, and Redis/Key Value state. The public certificate
verification page is `/verify-certificate?token=…`.

## Backend testing and coverage

The backend test suite uses **pytest** with **pytest-cov**. It combines API
controller tests using an isolated in-memory SQLite database with unit tests
that mock Redis, SQLAlchemy sessions, HTTP weather calls, and PDF rendering.
Coverage is measured across backend controllers, services, utilities, core
logic, and design-pattern modules; `backend/pytest.ini` enforces a minimum of
**50% line/branch coverage**.

Run locally from `backend/` after installing requirements:

```bash
pytest
```

Or run in the local Docker backend container:

```bash
docker compose exec -w /workspace backend pytest
```
