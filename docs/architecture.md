# Current Architecture

## Overview

Furfuri Nagar Union Parishad is a single-union web application. A React/Vite
SPA provides public, citizen, and staff interfaces. FastAPI exposes the REST
API under `/api/v1`, SQLAlchemy accesses PostgreSQL, and Alembic owns schema
migrations. Redis is used for token revocation and optional cache behavior.

```mermaid
flowchart LR
  Browser -->|HTTPS| Nginx
  Nginx -->|/| SPA[React SPA]
  Nginx -->|/api/*| API[FastAPI]
  API --> DB[(PostgreSQL / Supabase)]
  API --> Cache[(Redis / Render Key Value)]
  API --> PDF[WeasyPrint PDF renderer]
  API --> Uploads[Persistent static uploads]
  API --> Weather[Weather provider]
```

## Runtime modes

| Mode | Command | Database |
| --- | --- | --- |
| Local | `docker compose -f docker-compose.yml up -d --build` | Local PostgreSQL container |
| Supabase compose | `docker compose -f docker-compose.production.yml up -d --build` | `DATABASE_URL` from `backend/.env` |
| Render | Blueprint in `render.yaml` | Supabase transaction pooler secret |

The Compose files are intentionally separate. Stop one before starting the
other because both expose Nginx on port 80 and use the same container names.

## Render delivery

`Dockerfile.render` builds the frontend with Vite, copies the compiled assets
into the runtime image, starts FastAPI on loopback, and has Nginx expose the
Render-provided `PORT`. Nginx serves the SPA and proxies `/api/` to FastAPI.
The runtime image contains the Cairo/Pango/Fontconfig libraries required by
WeasyPrint to generate certificate PDFs. The Render blueprint also provisions
Key Value, runs Alembic before deploy, and mounts a persistent disk at
`/app/backend/static` for user uploads.

## Application boundaries

- `frontend/src`: routes, layouts, UI features, query state, API client.
- `backend/app/api/endpoints`: HTTP endpoints and authorization checks.
- `backend/app/models`: SQLAlchemy entities.
- `backend/app/schemas`: request/response validation contracts.
- `backend/app/services` and `utils`: audit, notification, tracking,
  certificates, and weather helpers.
- `backend/app/patterns`: explicit Singleton, Factory, Strategy, Observer,
  Facade, and Adapter implementations.
- `backend/app/assets/fonts`: bundled PDF fonts for Bangla certificate content
  and handwritten authority signatures.
- `backend/alembic`: database migrations; schema source of truth.

## Public URLs

The browser/API share an origin in Docker and Render. `VITE_API_BASE_URL`
defaults to `/api/v1`. Certificate verification uses `PUBLIC_APP_URL`, not a
hard-coded host:

```text
PUBLIC_APP_URL=https://furfurinagarup.onrender.com
https://furfurinagarup.onrender.com/verify-certificate?token=TOKEN
```

For local work `PUBLIC_APP_URL=http://localhost` is used. Certificate HTML is
generated in memory, rendered into a PDF, and returned directly; no PDF or QR
file is persisted. The citizen certificate preview obtains its scannable QR
image from the public, on-demand endpoint
`GET /api/v1/certificates/{certificate_id}/qr`. Both QR forms encode the
configured public verification URL. Noto Sans Bengali and Caveat are embedded
in the certificate source so Bangla text and handwritten signatures do not
depend on external font downloads or server font availability.
