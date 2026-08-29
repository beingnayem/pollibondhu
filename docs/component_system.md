# Component System

The frontend lives in `frontend/src/components` and is organized by feature:

- `auth`: login, registration, authentication context, route protection.
- `layout`: public citizen shell and staff/admin shell.
- `services`: service directory, dynamic renderer, citizen portal, profiles,
  payment instructions, certificate verification.
- `admin`: management modules, drawers, pagination, status badges, dashboards.
- `shared`: reusable workflow timeline and weather card.
- `common`: language context, global search, shared primitives.

## Shared patterns

- `apiClient` sends requests to `/api/v1`, attaches the JWT, and returns typed
  API errors.
- TanStack Query owns server-state loading/refetching/invalidation.
- `ProtectedRoute` enforces authenticated routes and role/permission guards.
- `Drawer`, `Pagination`, `StatusBadge`, and `ApplicationTimeline` are reused
  across management and citizen workflows.
- Application detail views normalize legacy/incomplete snapshots so records do
  not crash the UI.

Components should use global CSS variables from `index.css`, responsive layout,
and accessible native controls. Do not encode database credentials or API hosts
inside components.
