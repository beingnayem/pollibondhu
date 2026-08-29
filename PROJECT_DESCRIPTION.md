# Furfuri Nagar Union Parishad Management System

## Project overview

Furfuri Nagar Union Parishad Management System is a full-stack digital public
service platform for a Union Parishad in Bangladesh. It brings citizen services,
administrative workflows, community engagement, payments, certificates, and
public information into one secure, responsive web application.

The platform is designed to reduce paper-based work, make service progress
visible to citizens, improve record keeping, and give Union Parishad staff a
clear operational dashboard.

## Problem addressed

Traditional Union Parishad service delivery often requires repeated office
visits, manual registers, unclear application progress, and difficult document
verification. This project provides a digital workflow where citizens can apply
for services, submit payment references, follow status updates, download
official certificates, and communicate with their local community.

## Primary users

| User | Main capabilities |
| --- | --- |
| Citizen | Register, manage profile, apply for services, track applications, submit payment information, download certificates, submit complaints, and join Shomaj community discussions. |
| Service Officer | Review applications, manage permitted workflow transitions, and support citizen service delivery. |
| Union Admin | Manage users, staff, service forms, payments, public content, and operational records. |
| Super Admin | Full administrative access, audit visibility, and system management. |
| Agriculture Officer | Publish agricultural information and manage consultation appointments. |
| Moderator / Content Manager | Moderate Shomaj content and manage approved public information modules. |

## Core capabilities

- Role-based authentication with JWT access and refresh tokens.
- Citizen and staff profiles with password-management support.
- Dynamic service forms with configurable fields, document requirements, fees,
  workflow steps, and certificate templates.
- Application tracking with immutable status history and notifications.
- Manual bKash and Nagad payment submission and authorized verification.
- Official PDF certificates with Furfuri Nagar branding, watermark, QR
  verification, Bangla font support, and handwritten authority signatures.
- Public certificate verification through a QR-code token and configured public
  domain.
- Shomaj community posts, comments, reactions, moderation, reports, and
  citizen engagement.
- Complaint, appointment, agriculture, announcements, events, surveys,
  development projects, NGO directory, emergency contacts, search, analytics,
  and audit-log modules.
- English and Bangla interface support with persistent language preference and
  responsive layouts for phone, tablet, and desktop screens.

## Certificate verification workflow

```text
Issued application
      |
      v
CertificateFacade creates certificate number and verification token
      |
      v
Server renders branded certificate HTML to PDF
      |
      +--> QR encodes PUBLIC_APP_URL/verify-certificate?token=...
      |
      v
Citizen downloads PDF / verifier scans QR
      |
      v
Public verification endpoint returns non-sensitive validity details
```

Certificate QR images are generated on demand and are not persisted as files.
The PDF embeds Noto Sans Bengali and Caveat fonts so Bangla content and
handwritten signatures remain consistent across local Docker and Render.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, React Router, TanStack Query |
| Backend | FastAPI, Pydantic, SQLAlchemy, Alembic |
| Database | PostgreSQL; Supabase transaction pooler for production |
| Cache | Redis or Render Key Value |
| PDF generation | WeasyPrint, Cairo/Pango runtime libraries |
| Deployment | Docker, Nginx, Render Blueprint |
| Testing | pytest and pytest-cov |

## Architecture and quality

The frontend and backend share a single public origin through Nginx. React
serves the public, citizen, and admin interfaces, while FastAPI exposes REST
endpoints under `/api/v1`. PostgreSQL stores operational data, Redis supports
token revocation and cache behavior, and Alembic manages schema changes.

The backend uses explicit software design patterns:

1. Singleton for the shared Redis client.
2. Factory Method for weather-provider selection.
3. Strategy for harvest-suitability policies.
4. Observer for complaint notifications and audit events.
5. Facade for certificate generation and PDF rendering.
6. Adapter for OpenWeatherMap response normalization.

The automated backend suite uses isolated in-memory database API tests and
mock-based unit tests for external dependencies. The configured coverage gate
requires at least 50% line and branch coverage; the current measured baseline
is 72.06%.

## Deployment model

The project supports two Docker modes:

- Local development: Docker Compose with local PostgreSQL and Redis.
- Production: Docker Compose/Render with Supabase PostgreSQL, environment-based
  secrets, and Render Key Value.

Production configuration uses environment variables for database access, JWT
security, CORS, Redis, weather-provider settings, and the public certificate
verification domain. No credentials are stored in source code.

## Project value

Furfuri Nagar Union Parishad Management System demonstrates how a local public
institution can deliver trustworthy, bilingual, accessible digital services.
It combines citizen-facing self-service with accountable staff workflows and
verifiable official documents in a platform designed for real community use.

## Related documentation

- [Project README](README.md)
- [System requirements](docs/SRS.md)
- [Architecture](docs/architecture.md)
- [Backend design patterns](docs/design_patterns.md)
- [Backend testing and coverage](docs/testing.md)
- [Localization and responsive UI](docs/localization.md)
- [Render deployment](docs/render_deployment.md)
