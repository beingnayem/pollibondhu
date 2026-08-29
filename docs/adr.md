# Architecture Decisions

| Decision | Status | Rationale |
| --- | --- | --- |
| FastAPI + Pydantic | Accepted | Typed REST API, validation, OpenAPI, dependency-based auth |
| React + Vite | Accepted | Responsive SPA and fast client build pipeline |
| PostgreSQL + Alembic | Accepted | Relational workflow data, UUID entities, controlled migrations |
| Supabase transaction pooler | Accepted | Managed production PostgreSQL with compatible connection URL |
| Separate local/production Compose | Accepted | Local database and Supabase modes cannot be confused |
| Manual bKash/Nagad verification | Accepted | Matches current Union workflow; no payment gateway dependency |
| PDF certificates rendered from HTML | Accepted | Downloadable, printable PDF documents with dynamic service data and QR verification |
| `PUBLIC_APP_URL` QR domain | Accepted | Certificate QR works locally and on any deployed HTTPS domain |
| Nginx single-origin deployment | Accepted | Serves SPA and proxies API without browser cross-origin complexity |
| Render Blueprint | Accepted | Repeatable Docker build, health check, migrations, disk, and cache |

The project is currently single-union. Multi-tenant isolation requires an
intentional schema and authorization redesign rather than reintroducing columns
ad hoc.
