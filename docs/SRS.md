# Software Requirements Specification

## Product

**Furfuri Nagar Union Parishad** is a single-union digital management system
for civic services in Bangladesh. The product supports public discovery,
citizen self-service, staff workflows, traceable payments, and certificate
verification.

## User roles

| Role | Main use |
| --- | --- |
| Citizen | Profile, services, applications, payments, certificates, community |
| SuperAdmin | Full system and audit access |
| UnionAdmin | Union administration, staff, services, payments, content |
| ServiceOfficer | Application review and operational workflow actions |
| AgricultureOfficer | Crop guidance, availability, and appointments |
| Moderator | Community and complaint moderation |
| ContentManager | Announcements, directories, surveys, projects |

## Functional requirements

1. Users can register with Bangladesh phone, profile, and password data, then
   log in with JWT access/refresh tokens.
2. Login redirects users to the dashboard appropriate to their role.
3. Citizens can view active dynamic service forms, submit applications, save
   local drafts, submit payment transaction IDs/screenshots, and see history.
4. Staff can manage service forms, fields, document requirements, workflow
   steps, applications, and permitted status transitions.
5. A payment may be submitted through bKash or Nagad and verified or rejected
   by authorized staff.
6. Issued applications can have an official PDF certificate with QR
   verification. PDF output includes a service-aware layout, logo watermark,
   embedded Bangla/signature fonts, and predefined chairman/co-chairman names.
   Certificate details must be verified publicly by token.
7. Citizens and staff receive persisted in-app notifications with valid route
   targets. `/certificates` maps to the citizen portal for issued certificates.
8. The system supports Shomaj posts, comments, likes, bookmarks, reports,
   complaints, announcements, surveys, events, projects, crop information,
   appointments, NGOs, emergency contacts, and audit logs.

## Non-functional requirements

- Public and authenticated endpoints use JSON REST contracts under `/api/v1`.
- Passwords are bcrypt-hashed; role checks run server-side.
- Production requires a strong `SECRET_KEY`, a PostgreSQL `DATABASE_URL`, HTTPS
  public URLs, and explicit CORS origins.
- Health checks report backend, PostgreSQL, and Redis/Key Value status.
- Static uploads persist on Render disk; multi-instance deployment requires
  object storage before scaling.
- The frontend supports responsive desktop/mobile layout, light/dark themes,
  and English/Bangla switching. Flexible content must wrap or scroll safely
  without viewport overflow.
- Certificate PDFs must render without network font dependencies.
- Backend automated tests enforce at least 50% combined line and branch
  coverage across controllers and backend logic.

## Out of scope

No automated mobile-financial-service payment gateway, external NID validation,
or multi-union tenant isolation is implemented. Payments are manual verification
records; the database is designed for the current single Furfuri Nagar union.
