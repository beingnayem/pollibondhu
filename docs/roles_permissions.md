# Roles and Permissions

The backend source of truth is `backend/app/core/permissions.py`. Frontend
route guards improve navigation; FastAPI permission checks remain authoritative.

| Role | Permitted work |
| --- | --- |
| Citizen | Apply, submit payment reference, post, complain, book agriculture appointments, vote |
| SuperAdmin | All configured management, review, content, payment, and global audit permissions |
| UnionAdmin | Staff, forms, applications, certificates, payments, agriculture, content, union audit |
| ServiceOfficer | Application review and permitted operational transitions |
| AgricultureOfficer | Availability and agriculture guidance |
| Moderator | Shomaj moderation and complaint classification |
| ContentManager | Directories, announcements, surveys, and projects |

## Rules

- Blocked users cannot use protected operations.
- Citizens can access only their own applications and history.
- ServiceOfficer transitions are restricted in `applications.py`; UnionAdmin and
  SuperAdmin use the broader allowed transition map.
- API dependencies enforce permission. Hiding a frontend control is not access
  control.

Common permission keys: `service:create_schema`, `service:review`,
`payment:verify`, `user:manage_staff`, `content:manage_announcements`,
`content:manage_surveys`, `project:update`, `agri:manage_slots`, and
`audit:read_union`.
