# Architecture Decision Records (ADR)
## Project: PolliBondhu (পল্লীবন্ধু) - Digital Union Parishad Platform

This document captures the architectural decisions made for the PolliBondhu platform, outlining their context, decisions, and consequences.

---

## Index of Decisions
1. [ADR-01: Choice of Backend Framework (FastAPI)](#adr-01-choice-of-backend-framework-fastapi)
2. [ADR-02: Choice of Frontend Framework (React + TypeScript)](#adr-02-choice-of-frontend-framework-react-typescript)
3. [ADR-03: Choice of Relational Database (PostgreSQL)](#adr-03-choice-of-relational-database-postgresql)
4. [ADR-04: Containerization and Local Orchestration (Docker & Compose)](#adr-04-containerization-and-local-orchestration-docker-compose)
5. [ADR-05: Web Server and Reverse Proxy (Nginx)](#adr-05-web-server-and-reverse-proxy-nginx)
6. [ADR-06: Communication Protocol (REST API over HTTP)](#adr-06-communication-protocol-rest-api-over-http)
7. [ADR-07: Authentication Strategy (Stateless JWT)](#adr-07-authentication-strategy-stateless-jwt)
8. [ADR-08: Frontend Structure (Feature-Based Architecture)](#adr-08-frontend-structure-feature-based-architecture)
9. [ADR-09: Form Design Strategy (Dynamic Service Forms)](#adr-09-form-design-strategy-dynamic-service-forms)
10. [ADR-10: Payment Verification Strategy (Manual MFS Verification)](#adr-10-payment-verification-strategy-manual-mfs-verification)
11. [ADR-11: Weather Integration Performance (Backend Caching)](#adr-11-weather-integration-performance-backend-caching)
12. [ADR-12: Choice of In-Memory Data Store (Redis)](#adr-12-choice-of-in-memory-data-store-redis)
13. [ADR-13: Backend Structure (Layered Clean Architecture)](#adr-13-backend-structure-layered-clean-architecture)

---

### ADR-01: Choice of Backend Framework (FastAPI)
*   **Status**: Accepted
*   **Context**: We need a backend framework that supports rapid REST API development, features high performance, offers native validation/schema modeling, and provides auto-generated OpenAPI documentation for easy testing.
*   **Decision**: Adopt **FastAPI** (Python-based).
*   **Consequences**:
    *   *Pros*: High execution speeds comparable to Node.js/Go; automatic schema serialization and client validation via Pydantic; auto-generated interactive swagger docs (`/docs`).
    *   *Cons*: Synchronous DB libraries (like sync psycopg2) can block event loops if async routes are structured incorrectly. We will use synchronous database sessions with standard ThreadPool executions to avoid this.

---

### ADR-02: Choice of Frontend Framework (React + TypeScript)
*   **Status**: Accepted
*   **Context**: The application handles interactive components (e.g. dynamic forms, complex admin verification tables). The frontend must load efficiently on low-bandwidth rural mobile networks.
*   **Decision**: Adopt **React (Single Page Application)** with **TypeScript** and **Vite**.
*   **Consequences**:
    *   *Pros*: Fast runtime rendering; component reusability; strong typing with TypeScript reduces client-side bugs; Vite provides extremely fast build times and small compiled footprints.
    *   *Cons*: Requires client-side bundle downloading on first load. We mitigate this through asset size optimization and lightweight dependencies (such as Lucide icons instead of bulky kits).

---

### ADR-03: Choice of Relational Database (PostgreSQL)
*   **Status**: Accepted
*   **Context**: Civic services applications require absolute transactional integrity (ACID), support for complex relationships (users, payments, certificates), and the ability to search structured fields quickly.
*   **Decision**: Adopt **PostgreSQL** as our primary relational database.
*   **Consequences**:
    *   *Pros*: Advanced indexing options; strong support for JSONB (which is critical for storing dynamic form field values); robust data integrity via foreign keys and constraints.
    *   *Cons*: Requires careful migration management (we will utilize Alembic to handle schema migrations).

---

### ADR-04: Containerization and Local Orchestration (Docker & Compose)
*   **Status**: Accepted
*   **Context**: We need a consistent, reproducible environment to build, deploy, and scale frontend static servers, backend APIs, databases, caches, and proxies locally and in production.
*   **Decision**: Use **Docker** and **Docker Compose**.
*   **Consequences**:
    *   *Pros*: Standardizes dependency installations (e.g., Python build dependencies, Node versions); simplifies multi-service launching; enforces network isolation rules by default.
    *   *Cons*: Adds virtualization overhead. However, this is negligible compared to the operational safety benefits.

---

### ADR-05: Web Server and Reverse Proxy (Nginx)
*   **Status**: Accepted
*   **Context**: We deploy the system on a single domain (`https://pollibondhu.com`). We must route static files to the React app and API queries to the backend server securely, while shielding backend ports from the public internet.
*   **Decision**: Place **Nginx** as the reverse proxy at the entry point of our infrastructure.
*   **Consequences**:
    *   *Pros*: High concurrency limits; efficient static file serving; easily handles TLS/SSL termination and reverse proxy path routing; isolates internal services inside the Docker bridge network.
    *   *Cons*: Adds another layer to compile/debug in the network configuration files.

---

### ADR-06: Communication Protocol (REST API over HTTP)
*   **Status**: Accepted
*   **Context**: The frontend and backend need a reliable, standard, and easy-to-debug protocol to exchange payloads, apply status updates, and download documents.
*   **Decision**: Use **REST API** with standard JSON payloads, supplemented by **WebSockets** only for real-time notifications.
*   **Consequences**:
    *   *Pros*: Framework-agnostic; clean decoupling; caching capabilities on HTTP levels; broad tool support.
    *   *Cons*: REST is pull-based. We address real-time updates (like application state changes) using a supplementary WebSocket channel.

---

### ADR-07: Authentication Strategy (Stateless JWT)
*   **Status**: Accepted
*   **Context**: The application serves thousands of citizens concurrently. Session storage in the database or server memory degrades scaling performance.
*   **Decision**: Use stateless **JSON Web Tokens (JWT)** for session validation.
*   **Consequences**:
    *   *Pros*: Server does not store session tables (scales horizontally easily); fast verification using cryptography signatures; fits REST paradigms.
    *   *Cons*: Revoking active tokens before their expiration date is complex. We address this by utilizing short token lifetimes (8 days) and blacklisting tokens in Redis upon logout if required.

---

### ADR-08: Frontend Structure (Feature-Based Architecture)
*   **Status**: Accepted
*   **Context**: Large applications categorized by standard flat directory layers (e.g., all components in one directory, all hooks in another) quickly become difficult to navigate and maintain as features grow.
*   **Decision**: Organize the React code in a **Feature-Based Architecture**.
*   **Consequences**:
    *   *Pros*: Enhances code modularity; related code (pages, hooks, api helpers, custom sub-components) is grouped together; simplifies parallel developer tasks.
    *   *Cons*: Slightly deeper directory structures.

---

### ADR-09: Form Design Strategy (Dynamic Service Forms)
*   **Status**: Accepted
*   **Context**: Union Parishad services change frequently, and different certificates require unique fields. Hardcoding each form in React violates DRY principles and requires code redeployments for small change requests.
*   **Decision**: Implement **Dynamic Service Forms** using database-stored JSON schemas.
*   **Consequences**:
    *   *Pros*: Allows Union Admins to construct and customize form structures via the admin UI in real-time; single generic renderer component on React handles all forms.
    *   *Cons*: Requires a custom JSON Schema interpreter on both frontend and backend. We implement Pydantic schema engines to check inputs dynamically.

---

### ADR-10: Payment Verification Strategy (Manual MFS Verification)
*   **Status**: Accepted
*   **Context**: Local Union Parishads collect certificate fees via mobile money (bKash/Nagad). Automatic MFS merchant API integrations are costly, require official business licenses, and introduce high technical integration barriers for rural administrations.
*   **Decision**: Adopt **Manual Payment Verification** based on Citizen TXID inputs and Admin ledgers.
*   **Consequences**:
    *   *Pros*: Zero setup cost; zero complex API dependencies; easy for rural admins to operate using standard phone dashboards.
    *   *Cons*: Requires administrative human effort to review and approve payments. We mitigate fraud by tracking unique TXIDs to block replay attacks.

---

### ADR-11: Weather Integration Performance (Backend Caching)
*   **Status**: Accepted
*   **Context**: Querying third-party weather forecast APIs on every dashboard load violates rate limits and slows down page rendering.
*   **Decision**: Implement **Backend Weather Caching** with a 3-hour TTL.
*   **Consequences**:
    *   *Pros*: Eliminates third-party API costs; reduces query times to <5ms; dashboard is robust against external weather provider outages.
    *   *Cons*: Weather updates can be slightly delayed (up to 3 hours), which is acceptable for agricultural applications.

---

### ADR-12: Choice of In-Memory Data Store (Redis)
*   **Status**: Accepted
*   **Context**: The backend needs a high-speed caching engine, rate-limit tracker, and session storage key-value mapping.
*   **Decision**: Configure **Redis** as our in-memory data store.
*   **Consequences**:
    *   *Pros*: Sub-millisecond response times; native support for key TTL expiry; handles rate-limiting calculations out-of-the-box.
    *   *Cons*: Introduces another infrastructure dependency. We keep Redis as a soft-dependency (e.g. system degrades to in-memory if Redis is down) where applicable.

---

### ADR-13: Backend Structure (Layered Clean Architecture)
*   **Status**: Accepted
*   **Context**: Business logic (e.g. state flow validations) placed directly inside FastAPI route handlers makes unit testing difficult and causes code duplication.
*   **Decision**: Structure the backend using **Layered Clean Architecture** (Routers -> Services -> Repositories).
*   **Consequences**:
    *   *Pros*: Implements Separation of Concerns; routes focus solely on HTTP parsing; business logic is easily mockable and unit-tested in isolation; database structures are encapsulated.
    *   *Cons*: Slightly increases boilerplate code (e.g. files needed for one API endpoint).
