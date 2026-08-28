# Database Schema Review & Corrections
## Project: PolliBondhu (পল্লীবন্ধু) - Digital Union Parishad Platform

This document captures the review findings and formal corrections for the PostgreSQL database entity design. It highlights normalization gaps, missing indexes/foreign keys, security concerns, and scalability optimization decisions.

---

## 1. Identified Issues & Diagnostics

### 1.1. Data Isolation & Query Performance (Missing `union_id` Shard-Keys)
*   **Problem**: High-volume tables (`service_applications`, `shomaj_posts`, `appointments`, and `manual_payments`) lack a direct `union_id` column.
*   **Consequences**:
    *   To load the Admin Dashboard of a specific Union Parishad, the system must join multiple tables (e.g. joining `service_applications` -> `service_forms` -> `unions`) to filter records.
    *   This degrades search performance as data grows and complicates row-level security (RLS) policies.
*   **Correction**: Add a foreign key `union_id` directly to `service_applications`, `shomaj_posts`, `appointments`, and `manual_payments`.

### 1.2. Missing Foreign Key Indexes (Performance Bottlenecks)
*   **Problem**: PostgreSQL does not automatically create indexes on foreign key constraints.
*   **Consequences**:
    *   Queries performing standard joins (e.g., matching comments to posts, or audit logs to actors) will cause full table sequential scans under load.
    *   Deleting a user or post will cause long-running cascade checks.
*   **Correction**: Define explicit B-Tree indexes on all foreign key columns.

### 1.3. Schema Versioning Drift (Dynamic Form Schemas)
*   **Problem**: `service_applications` references the active `service_forms` ID.
*   **Consequences**:
    *   If a Union Admin modifies the form inputs schema definition (e.g., adding/removing mandatory attachments) in `service_forms`, past application records in `service_applications` will no longer match the schema, causing frontend rendering and validation crashes.
*   **Correction**: Snapshot the schema version or store a read-only frozen copy of the dynamic form schema directly within `service_applications` at the moment of submission.

### 1.4. Missing Index on Vote Aggregations
*   **Problem**: In `poll_votes`, we query and group votes by choice (`choice_id`) to display real-time survey results.
*   **Consequences**:
    *   Compiling poll results triggers a full table scan on `poll_votes`.
*   **Correction**: Add a B-Tree index on `poll_votes.choice_id`.

---

## 2. Technical Corrections Specification

The following changes must be applied to the PostgreSQL entity configurations:

### 2.1. Add Shard Keys (`union_id`) to High-Volume Tables
```
[service_applications] 
  + union_id : UUID (FK references unions(id) ON DELETE RESTRICT)

[manual_payments]
  + union_id : UUID (FK references unions(id) ON DELETE RESTRICT)

[shomaj_posts]
  + union_id : UUID (FK references unions(id) ON DELETE CASCADE)

[appointments]
  + union_id : UUID (FK references unions(id) ON DELETE CASCADE)
```

### 2.2. Implement Missing Indexes
Add the following indexing rules to the schema:
*   **`users`**:
    *   `idx_users_union_id` (B-Tree)
*   **`profiles`**:
    *   `idx_profiles_user_id` (B-Tree)
*   **`service_applications`**:
    *   `idx_applications_union_id` (B-Tree)
    *   `idx_applications_form_id` (B-Tree)
    *   `idx_applications_citizen_id` (B-Tree)
*   **`manual_payments`**:
    *   `idx_payments_union_id` (B-Tree)
    *   `idx_payments_application_id` (B-Tree)
    *   `idx_payments_verified_by` (B-Tree)
*   **`application_status_history`**:
    *   `idx_status_history_application_id` (B-Tree)
    *   `idx_status_history_changed_by` (B-Tree)
*   **`shomaj_posts`**:
    *   `idx_shomaj_posts_union_id` (B-Tree)
    *   `idx_shomaj_posts_user_id` (B-Tree)
*   **`shomaj_comments`**:
    *   `idx_shomaj_comments_post_id` (B-Tree)
    *   `idx_shomaj_comments_user_id` (B-Tree)
*   **`appointments`**:
    *   `idx_appointments_union_id` (B-Tree)
    *   `idx_appointments_farmer_id` (B-Tree)
    *   `idx_appointments_officer_id` (B-Tree)
*   **`poll_votes`**:
    *   `idx_poll_votes_choice_id` (B-Tree)
*   **`audit_logs`**:
    *   `idx_audit_logs_union_id` (B-Tree)
    *   `idx_audit_logs_actor_id` (B-Tree)

### 2.3. Dynamic Form Snapshot Schema
Modify the `service_applications` table schema to include a versioned snapshot of the dynamic form schema to prevent validation drift:
*   **`service_applications`**:
    *   Add field: `schema_snapshot` : `JSONB` (Not Null) -- Captured dynamic form fields definition at the time of citizen submission.

---

## 3. Database Security Controls

1.  **Row-Level Security (RLS)**: Enforce RLS policies using `union_id` to ensure that Union Admins and local staff queries are strictly contained within their assigned Union scope:
    ```sql
    CREATE POLICY union_isolation_policy ON service_applications
    USING (union_id = current_setting('app.current_union_id', true)::uuid);
    ```
2.  **Audit Enforcement**: State mutations inside tables (`users`, `service_applications`, `manual_payments`, `certificates`) must trigger database-level updates to the `audit_logs` table via triggers.
