# Database Entities

Alembic migrations in `backend/alembic` are the database schema source of
truth. Runtime is single-union: obsolete `union_id` tenant columns were removed
from users, forms, applications, and complaints.

| Area | Tables |
| --- | --- |
| Identity | `unions`, `users`, `profiles`, `user_notifications`, `audit_logs` |
| Services | `service_forms`, `service_fields`, `service_document_requirements`, `service_workflow_steps` |
| Applications | `service_applications`, `application_status_history`, `payments`, `certificates` |
| Community | `shomaj_posts`, `shomaj_comments`, `shomaj_likes`, `shomaj_bookmarks`, `shomaj_post_reports` |
| Public operations | `complaints`, `complaint_timeline_entries`, `announcements`, `events`, `event_registrations` |
| Agriculture | `crops`, `officer_availability`, `appointments` |
| Content | `ngos`, `emergency_contacts`, `development_projects`, `project_timeline_updates`, survey tables |

Users have one optional profile. Forms own fields, document requirements, and
workflow steps. Applications preserve `schema_snapshot` so past records remain
renderable after form edits. An issued application has one certificate at most.

Do not alter Supabase tables manually. Create and review an Alembic migration,
then run `alembic upgrade head` on the intended environment.
