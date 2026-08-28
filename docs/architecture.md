# Software Architecture Design
## Project: PolliBondhu (পল্লীবন্ধু) - Digital Union Parishad Platform

This document describes the comprehensive system architecture, component integrations, network isolation topologies, and data flows of the PolliBondhu platform.

---

## 1. System Overview

PolliBondhu is built on a decoupled, containerized full-stack architecture using a React SPA frontend, a FastAPI Python backend, a PostgreSQL relational database, and a Redis cache, all orchestrated behind a single Nginx reverse proxy.

```mermaid
graph TD
    User[Citizen / Administrator Browser] -->|HTTPS Port 80/443| Nginx[Nginx Reverse Proxy]
    
    subgraph Internal Docker Network [Isolated Private Net]
        Nginx -->|Route '/'| FE[React Frontend Service]
        Nginx -->|Route '/api/v1/*'| BE[FastAPI Backend Application]
        Nginx -->|Route '/ws/*'| BE
        
        BE -->|SQL query / Port 5432| DB[(PostgreSQL Database)]
        BE -->|Cache & Session / Port 6379| Redis[(Redis Key-Value Cache)]
        BE -->|Write Attachments| Disk[Mounted Storage Volume]
    end
    
    BE -.->|External API calls| WeatherAPI[Weather Provider API]
    classDef public fill:#f96,stroke:#33,stroke-width:2px;
    classDef private fill:#5c9,stroke:#33,stroke-width:2px;
    class User,Nginx public;
    class FE,BE,DB,Redis,Disk private;
```

---

## 2. Component Architectures

### 2.1. Frontend Architecture (React + TypeScript)
The frontend utilizes a feature-based modular structure built on Vite. It enforces strict separation of components, business logic hooks, and routing layers.

*   **Structure**:
    ```
    /frontend/src/
    ├── assets/          # Static files (logos, standard vectors)
    ├── components/      # Global, reusable UI components (Buttons, Cards, Badges, Modals)
    ├── context/         # Auth, Localization, and Global Application state Providers
    ├── features/        # Module-specific code containing components, hooks, and pages
    │   ├── auth/        # Login, Registration pages
    │   ├── services/    # Service Catalog, Dynamic Form Renderer
    │   ├── shomaj/      # Community Feed, Post Editors
    │   ├── complaints/  # Report forms, Anonymous toggle controls
    │   └── admin/       # Verification tables, Analytics plots
    ├── hooks/           # Reusable custom hooks (e.g. useTheme, useLocalStorage)
    ├── index.css        # Centralized Design Token definitions (CSS variables)
    └── App.tsx          # Router, QueryClient, and main layout container
    ```
*   **Key Libraries**:
    *   `react-router-dom`: Client-side routing with route guards enforcing role restrictions.
    *   `@tanstack/react-query`: Server state synchronization, automated caching, cache invalidation, and query retries.
    *   `lucide-react`: Lightweight, vector-based civic icon library.

### 2.2. Backend Architecture (FastAPI)
The backend follows a Layered Architecture separating controller routers, business logic services, and database layers to implement SOLID principles.

```mermaid
graph LR
    Client --> Routers[1. Routers / Controllers]
    Routers -->|Validate Pydantic Schemas| Services[2. Services / Business Layer]
    Services -->|State Machine & Logic| Repositories[3. Repositories / Data Access]
    Repositories -->|SQLAlchemy query| DB[(PostgreSQL Database)]
    Services -.->|Read/Write Cache| Cache[(Redis Cache)]
```

*   **1. Routers / Controllers**: Define API routes, parameter validations via Pydantic, and inject dependencies (like active database sessions and authenticated user roles).
*   **2. Services / Business Layer**: Process state machines (e.g., application flow: `Submitted` -> `Payment Verification Pending` -> `Under Review` -> `Approved`). This layer coordinates file processing, PDF certificate generation, and notification dispatches.
*   **3. Repositories / Data Access**: Encapsulates SQL transactions using SQLAlchemy ORM to isolate database logic from business workflows.

### 2.3. Database Architecture (PostgreSQL)
A relational layout configured to guarantee data integrity, relational constraints, performance indexing, and detailed history tracking.

*   **Core Entity-Relationship Schema**:
    *   `users`: Primary user record (ID, phone number, hashed password, role classification, status, union_id).
    *   `profiles`: Detailed personal information (NID, Birth Registration, full name in English/Bangla, Ward, village address).
    *   `unions`: Configurations for specific Union Parishads (MFS account details, coordinates, localized contact numbers).
    *   `service_forms`: Dynamic form templates mapping available services to JSON schemas defining expected input fields.
    *   `service_applications`: Individual service requests (state tracker, user reference, link to dynamic values table, status log).
    *   `manual_payments`: Transaction information (unique TXID, amount, provider bKash/Nagad, screenshot reference path, verification logs).
    *   `certificates`: Generated certificates (linking to application, PDF file storage path, unique validation UUID).
    *   `complaints`: Citizen grievance details (category, text, anonymous flag, attachments, status tracker).
    *   `audit_logs`: Administrative actions log for system operations.
*   **Indexing & Constraints**:
    *   *Unique Constraints*: Enforced on `users.phone`, `profiles.nid`, `profiles.brn`, and `manual_payments.txid`.
    *   *Indexes*: Created on foreign keys (`user_id`, `union_id`, `application_id`) and status columns to optimize query execution times.

### 2.4. API Architecture
*   **Protocol**: RESTful JSON API.
*   **Base URL**: `/api/v1/`
*   **Input/Output Contracts**: Modeled using Pydantic. SQLAlchemy database models are never exposed directly to routers; Pydantic schemas filter and serialize outputs.
*   **Standard Errors**: Exception handlers intercept system failures (e.g., `ObjectNotFoundError`) and output standardized JSON error shapes:
    ```json
    {
      "error": "Not Found",
      "detail": "The requested service application does not exist.",
      "code": "RESOURCE_NOT_FOUND"
    }
    ```

### 2.5. Authentication & Authorization Architecture
*   **Authentication**: Stateless JSON Web Tokens (JWT).
    *   Login computes bcrypt validation. On success, generates a JWT signed with `HMAC-SHA256` containing user scopes:
        ```json
        {
          "sub": "user_id_uuid",
          "role": "UnionAdmin",
          "union_id": "union_id_uuid",
          "exp": 1898516000
        }
        ```
    *   Frontend attaches this token as a `Bearer` header on every API request.
*   **Authorization**: Decorator dependencies on the backend verify role-based permissions (RBAC) and row-level context matches (checking if a client trying to view application `X` has the same `user_id` or is an admin of the matching `union_id`).

### 2.6. File Storage Architecture
*   **Rule**: Prevent direct public accessibility of citizen documentation (NID scans, certificates).
*   **Upload flow**: Files are uploaded through standard multipart forms. Backend validates size (< 5MB) and media type (PDF, PNG, JPG).
*   **Storage**: Written to a local host directory mounted to the backend container as a Docker volume (`/workspace/storage/uploads`).
*   **Access Policy**: Saved files are assigned obscure hashed filenames. The public directory is not served directly by Nginx. Access goes through a protected route:
    `GET /api/v1/files/{file_id}`
    This router performs authentication and authorization checks before serving the raw file stream.

### 2.7. Notification Architecture
*   **Storage**: Notifications are registered in the `user_notifications` table (ID, recipient_id, message, read_status, created_at).
*   **Delivery channels**:
    *   *Pull*: Client dashboard fetches active unread counts during startup.
    *   *Push (Real-time)*: Persisted WebSocket connections. Upon backend dispatch, a connection manager matches active channels with the recipient's `user_id` and forwards the notification payload directly. If the socket is disconnected, the message persists in the database for later fetch.

### 2.8. Weather Caching Architecture
*   **Rule**: Do not query third-party weather APIs on every client page load to avoid rate limits and latency.
*   **Flow**:
    1.  Frontend calls `GET /api/v1/weather`.
    2.  Backend queries Redis for the key `weather:union_{id}`.
    3.  *Cache Hit*: Immediately returns data (1ms).
    4.  *Cache Miss*: Backend calls OpenWeatherMap API, retrieves the temperature and forecast, writes to Redis with a 3-hour TTL, and returns the response.

### 2.9. Payment Verification Architecture
*   **Mechanism**: Manual verification.
*   **Flow**:
    1.  Citizen transfers money manually using their mobile device.
    2.  Citizen inputs the TXID, Amount, and Provider into PolliBondhu.
    3.  Backend creates a `manual_payments` record with state `pending`, mapping it to the citizen application.
    4.  Admin views pending payments, verifies manually, and triggers validation.
    5.  Backend moves payment state to `verified` and transitions the application to the next review step.

---

## 3. End-to-End Data Flow

The diagram below maps the complete data flow of a citizen applying for a certificate requiring fees:

```mermaid
sequenceDiagram
    autonumber
    actor Citizen
    participant Nginx
    participant FE as React Frontend
    participant BE as FastAPI Backend
    participant DB as PostgreSQL
    participant Cache as Redis Cache
    actor Admin

    Citizen->>FE: Select Service & Fill Form
    FE->>BE: POST /api/v1/applications (Dynamic Payload)
    Note over BE: Validate inputs against Pydantic schema & Form definition
    BE->>DB: Insert Application (state: Submitted)
    DB-->>BE: Confirm Write
    BE-->>FE: Return Application ID (state: Submitted)
    FE-->>Citizen: Render Form Submitted. Awaiting Payment.

    Note over Citizen: Citizen makes manual bKash transaction
    Citizen->>FE: Inputs TXID, Amount, MFS Provider
    FE->>BE: POST /api/v1/applications/{id}/pay (TXID payload)
    Note over BE: Check TXID uniqueness constraint
    BE->>DB: Insert Payment & Update Application (state: Payment Verification Pending)
    DB-->>BE: Confirm Transaction Write
    BE-->>FE: Return Verification Pending
    FE-->>Citizen: Update UI to "Awaiting Verification"

    Admin->>FE: Open Admin Payment Dashboard
    FE->>BE: GET /api/v1/payments/pending
    BE->>DB: Query pending payments
    DB-->>BE: List payments
    BE-->>FE: Return payments array
    FE-->>Admin: Render TXIDs table

    Note over Admin: Admin checks MFS ledger manually
    Admin->>FE: Click "Verify Payment"
    FE->>BE: POST /api/v1/payments/{payment_id}/verify (approved)
    BE->>DB: Update Payment Status & Update Application (state: Awaiting Review)
    DB-->>BE: Confirm Write
    BE->>DB: Create Notification for Citizen
    BE->>FE: Return status confirmed
    FE-->>Admin: Remove row from queue
    BE-->>Citizen: Push update via WebSocket (notify state change)
```
