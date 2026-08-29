# Backend Testing and Coverage

## Purpose

The Furfuri Nagar Union Parishad backend is tested with **pytest** and
**pytest-cov**. The suite combines isolated unit tests and API/controller tests
to protect application workflows, business rules, and error paths.

## Framework and configuration

- Framework: `pytest`
- Coverage tool: `pytest-cov`
- Test configuration: `backend/pytest.ini`
- Test location: `backend/tests/`
- Database used by API tests: isolated in-memory SQLite, configured in
  `backend/tests/conftest.py`

The coverage configuration measures these backend layers:

- `app.api.endpoints` — FastAPI controllers
- `app.services` — application services
- `app.utils` — reusable business utilities
- `app.core` — configuration, security, Redis support, and error helpers
- `app.patterns` — design-pattern implementations

Branch coverage is enabled and the build fails below **50%** total coverage:

```ini
--cov-branch
--cov-fail-under=50
```

## Run the tests

With Docker:

```bash
docker compose exec -w /workspace backend pytest
```

Without Docker, from `backend/` after installing `requirements.txt`:

```bash
pytest
```

To write an HTML coverage report for local inspection:

```bash
pytest --cov-report=html
```

Open `backend/htmlcov/index.html` after the command completes.

## Test types

### API and controller tests

The existing API tests exercise authentication, RBAC, applications, services,
payments, certificates, profiles, complaints, Shomaj, surveys, events, search,
projects, NGOs, emergency contacts, unions, and weather routes. These use
FastAPI `TestClient` with a fresh in-memory database for every test.

### Isolated unit tests

The following focused unit tests use mocks/stubs rather than real external
systems:

| Area | Test file | Isolation method |
| --- | --- | --- |
| Passwords, JWT, blacklist cache | `test_core_security_unit.py` | Mock Redis client; JWT decoded locally |
| Tracking IDs | `test_tracking_unit.py` | Mock SQLAlchemy query chain and random suffixes |
| Notifications and audit logs | `test_services_unit.py` | Mock SQLAlchemy session |
| Certificate QR/PDF facade | `test_certificate_facade_unit.py` | Stub WeasyPrint engine; no real PDF service required |
| OpenWeatherMap adapter | `test_weather_adapter_unit.py` | Mock `urllib.request.urlopen`; no network request |
| Design patterns | `test_design_patterns.py` | In-memory/cache-safe collaborators |

## Latest measured result

The measured baseline from the full Docker run was:

```text
103 passed, 1 test-code failure
Total coverage: 72.06%
Required coverage: 50%
```

The failure was a missing `Mock` import in
`test_certificate_facade_unit.py`, not an application defect. It has been
corrected. Run the command above after every change; the coverage gate remains
the source of truth for acceptance. The recorded **72.06%** baseline exceeds
the required 50% threshold.

## Continuous-integration recommendation

Run the following command in every pull request and before release:

```bash
docker compose exec -T -w /workspace backend pytest
```

Treat a non-zero result, any failing test, or coverage below 50% as a release
blocker. Keep live Supabase, production Redis, external weather requests, and
production credentials outside the test environment.

## Test design rules

1. Unit tests must not call live Supabase, Redis, OpenWeatherMap, or other
   external systems.
2. Use mocks or stubs at integration boundaries.
3. API tests must use the in-memory test database, never production data.
4. Cover successful, validation, authorization, and error paths where they are
   relevant to a workflow.
5. Keep the 50% branch/line coverage gate enabled in `pytest.ini`.
