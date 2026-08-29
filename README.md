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
  status history, and HTML certificate download.
- Certificate QR verification, Furfuri Nagar branding, signatures, watermark,
  and print-safe premium styling.
- Admin workspaces for users/staff, services, applications, payments,
  announcements, complaints, agriculture, appointments, directories, events,
  surveys, projects, analytics, and audit logs.
- Community Shomaj posts, notifications, emergency contacts, crops, NGOs, and
  weather support.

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
`/api/v1/certificates/{certificate_id}/qr`; downloaded certificate HTML embeds
the same verification QR code. Both point to
`PUBLIC_APP_URL/verify-certificate?token=…`.

## Deployment

Render is configured through [render.yaml](render.yaml). It builds
[Dockerfile.render](Dockerfile.render), runs Alembic migrations before deploy,
serves the React bundle with Nginx, proxies `/api`, attaches persistent upload
storage, and uses a managed Key Value cache. See
[Render deployment](docs/render_deployment.md).

## Documentation

- [System requirements](docs/SRS.md)
- [Architecture](docs/architecture.md)
- [Roles and permissions](docs/roles_permissions.md)
- [Database entities](docs/database_entities.md) and [ERD](docs/erd.md)
- [User journeys](docs/user_journeys.md)
- [Domain modules](docs/domain_modules.md)
- [Design tokens](docs/design_tokens.md), [visual direction](docs/visual_direction.md), and [UX standards](docs/ux_standards.md)
- [Architecture decisions](docs/adr.md) and [database review](docs/database_review.md)

## Verification

The API health endpoint is `/api/v1/health`. A healthy deployment reports the
backend, PostgreSQL database, and Redis/Key Value state. The public certificate
verification page is `/verify-certificate?token=…`.
