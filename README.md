# PolliBondhu (পল্লীবন্ধু) - Digital Union Parishad Platform

PolliBondhu is a modern, digital Union Parishad platform tailored for rural municipalities in Bangladesh. It connects citizens with local government services, community boards (Shomaj), agricultural consultation, dynamic forms, and transaction verifications.

---

## 1. Repository Structure

This repository follows a strict architectural and operational layout:

```
/
├── backend/            # FastAPI, SQLAlchemy, Alembic, Pydantic, JWT Auth
├── frontend/           # React, TypeScript, Vite, TanStack Query, CSS Tokens
├── infra/              # Orchestration files (Nginx, SSL/TLS reverse proxy configurations)
├── docs/               # Formal system, database, and design documentation
├── docker-compose.yml  # Unified orchestration for development
└── README.md           # This file
```

---

## 2. Project Documentation Index

Detailed requirements, data structures, and styling guidelines are available in the [docs](file:///Code/MU/Gogol_Web/docs) folder:
*   [SRS (Software Requirements)](file:///Code/MU/Gogol_Web/docs/SRS.md) - Project scope, target user personas, module requirements, and system boundaries.
*   [Role & Permission Architecture](file:///Code/MU/Gogol_Web/docs/roles_permissions.md) - Complete RBAC definition, role responsibilities, and functional permission matrix.
*   [User Journeys](file:///Code/MU/Gogol_Web/docs/user_journeys.md) - Step-by-step descriptions for the 16 core citizen, admin, and officer workflows.
*   [System Architecture Design](file:///Code/MU/Gogol_Web/docs/architecture.md) - System layout, network isolation plans, and dynamic component data flows.
*   [Domain Modules Structure](file:///Code/MU/Gogol_Web/docs/domain_modules.md) - Responsibilities, public methods, and event loops for the 19 domain modules (circular dependency check).
*   [ADRs (Architecture Decisions)](file:///Code/MU/Gogol_Web/docs/adr.md) - Rationale, context, and consequences for 13 major technical choices.
*   [Database Entities Schema](file:///Code/MU/Gogol_Web/docs/database_entities.md) - Complete PostgreSQL entity properties, data types, keys, and indexing rules.
*   [Entity Relationship Diagram (ERD)](file:///Code/MU/Gogol_Web/docs/erd.md) - Cardinality guidelines, foreign keys, and ER mappings.
*   [Database Schema Review & Corrections](file:///Code/MU/Gogol_Web/docs/database_review.md) - Schema validation version drift resolutions, RLS configuration, and performance indexing.
*   [Visual Identity & Direction](file:///Code/MU/Gogol_Web/docs/visual_direction.md) - Design principles, Bangladesh-inspired emerald and amber theme, typography, and touch target rules.
*   [Centralized Design Tokens](file:///Code/MU/Gogol_Web/docs/design_tokens.md) - Standardized layout, padding, font-scale, and transition speed variables.
*   [Reusable Component System](file:///Code/MU/Gogol_Web/docs/component_system.md) - Scaffolding layout templates, atomic primitives, and composite widgets.
*   [User Experience (UX) Standards](file:///Code/MU/Gogol_Web/docs/ux_standards.md) - Skeletons, validation behaviors, dialog triggers, and mobile navigation principles.

---

## 3. Local Development Startup

For a Render production deployment, see
[Render deployment](docs/render_deployment.md).

### 3.1. Prerequisite Checks
Ensure you have the following installed on your machine:
*   Python 3.11+
*   Node.js 20+
*   PostgreSQL 15+ (if running without Docker)
*   Redis 7+ (if running without Docker)

### 3.2. Running with Docker Compose (Recommended)
Launch the complete isolated network (PostgreSQL, Redis, FastAPI, React, and Nginx reverse proxy) in one go:
```bash
docker compose -f docker-compose.yml up --build
```
Once started, the application will be accessible at:
*   Frontend: `http://localhost/` (routed through Nginx)
*   Backend API Swagger Docs: `http://localhost/api/v1/docs` (routed through Nginx)
*   *Note: Only the Nginx port is exposed to the host machine. Databases and intermediate APIs remain private inside the Docker network.*

### 3.3. Running Locally (Without Docker)
1.  **Start Backend**:
    ```bash
    cd backend
    python3 -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt
    PYTHONPATH=. uvicorn app.main:app --reload --port 8000
    ```
2.  **Start Frontend**:
    ```bash
    cd frontend
    npm install
    npm run dev
    ```

### 3.4. Database environments

Local development defaults to the PostgreSQL container in `docker-compose.yml`.
For production, the backend reads `DATABASE_URL` from the deployment environment;
use the Supabase URL with `sslmode=require` and URL-encode reserved password
characters (for example, `@` becomes `%40`). Do not commit this value to an
`.env` file. The production Compose configuration is available as:

```bash
docker compose -f docker-compose.production.yml up --build
```

Before starting a production backend, run database migrations from the backend
container or deployment release command:

```bash
alembic upgrade head
```

To validate the deployed database configuration without changing data, use:

```bash
PYTHONPATH=. python scripts/check_database_connection.py
```
