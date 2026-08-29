# Domain Modules

| Module | Primary models/endpoints | Responsibility |
| --- | --- | --- |
| Auth and profile | `auth`, `profile`, `User`, `Profile` | Registration, JWT, password reset, profile photo/data |
| Union settings | `unions`, `Union` | Furfuri Nagar public/payment configuration |
| Users/staff | `admin_users`, `User` | Roles, blocking, administration |
| Services | `services`, service form models | Dynamic forms and certificate templates |
| Applications | `applications` | Submission, snapshots, history, workflow transitions |
| Payments | `payments`, `Payment` | MFS transaction submission and staff verification |
| Certificates | `certificates`, `CertificateFacade` | On-demand QR PNG, embedded-font PDF download, public verification |
| Notification/audit | notification service, `AuditLog`, domain events | Persisted alerts and action traceability |
| Community | `shomaj`, complaints | Posts, moderation, reports, complaint timelines |
| Agriculture | crops, appointments | Advice, officer availability, bookings |
| Public content | announcements, events, surveys, projects, NGOs, contacts | Citizen information and participation |

Endpoint controllers coordinate request validation and authorization. Models
persist data. Services/utilities provide reusable cross-module behavior. Avoid
calling frontend code from backend modules or bypassing model/schema contracts.
