# Database Review and Operating Rules

## Current safeguards

- UUID primary keys reduce predictable record identifiers.
- Unique constraints protect phone numbers, profile identifiers where supplied,
  certificate numbers/tokens, payment transaction IDs, and selected relations.
- Application status and payment status constraints prevent invalid states.
- Application `schema_snapshot` preserves form display data at submission time.
- Status history and audit logs retain workflow traceability.

## Operational rules

1. Apply schema changes through Alembic only.
2. Back up the Supabase database before destructive migration work.
3. Test a migration in local PostgreSQL before production.
4. Keep `DATABASE_URL` only in encrypted environment settings.
5. Use the Supabase pooler URL with `sslmode=require` for Render.
6. Validate health after deployment at `/api/v1/health`.

## Known limits

The system is single-union. Uploaded files are stored on the local runtime disk;
Render uses a persistent disk and should remain a single instance until uploads
move to object storage. Demo records are for demonstration only and must be
changed or removed before public operation.
