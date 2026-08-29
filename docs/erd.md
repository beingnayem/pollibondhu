# Entity Relationship Diagram

```mermaid
erDiagram
  USERS ||--o| PROFILES : owns
  USERS ||--o{ SERVICE_APPLICATIONS : submits
  SERVICE_FORMS ||--o{ SERVICE_FIELDS : defines
  SERVICE_FORMS ||--o{ SERVICE_DOCUMENT_REQUIREMENTS : requires
  SERVICE_FORMS ||--o{ SERVICE_WORKFLOW_STEPS : routes
  SERVICE_FORMS ||--o{ SERVICE_APPLICATIONS : receives
  SERVICE_APPLICATIONS ||--o{ APPLICATION_STATUS_HISTORY : records
  SERVICE_APPLICATIONS ||--o{ PAYMENTS : has
  SERVICE_APPLICATIONS ||--o| CERTIFICATES : issues
  USERS ||--o{ USER_NOTIFICATIONS : receives
  USERS ||--o{ SHOMAJ_POSTS : writes
  SHOMAJ_POSTS ||--o{ SHOMAJ_COMMENTS : contains
  EVENTS ||--o{ EVENT_REGISTRATIONS : has
  SURVEYS ||--o{ SURVEY_QUESTIONS : contains
  SURVEY_QUESTIONS ||--o{ SURVEY_OPTIONS : offers
```

All application-facing primary keys are UUIDs. Detailed columns, constraints,
and migration history are documented by the SQLAlchemy models and Alembic files.
