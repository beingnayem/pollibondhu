# PostgreSQL Database Entities Schema Design
## Project: PolliBondhu (পল্লীবন্ধু) - Digital Union Parishad Platform

This document captures the formal PostgreSQL relational database design for the PolliBondhu platform. All tables utilize `UUID` as primary keys to prevent ID enumeration vulnerabilities (IDOR).

---

## Entity-Relationship Summary Map

```
  [unions] 1 ------ * [users] 1 ------ 1 [profiles]
     |                 |  1
     |                 +------------- * [shomaj_posts]
     |                 +------------- * [complaints]
     |                 +------------- * [service_applications]
     |                 +------------- * [appointments]
     |                 +------------- * [poll_votes]
     |
     +-- 1 ------ * [service_forms] 1 ------ * [service_applications]
     +-- 1 ------ * [development_projects]
     +-- 1 ------ * [ngos]
     +-- 1 ------ * [events]
     +-- 1 ------ * [polls]
     +-- 1 ------ * [announcements]

  [service_applications] 1 ------ 1 [manual_payments]
  [service_applications] 1 ------ 1 [certificates]
  [service_applications] 1 ------ * [application_status_history]
```

---

## Entity Tables Reference

### 1. `unions`
*   **Purpose**: Stores individual Union Parishad profile properties, location details, and configure payment variables.
*   **Fields**:
    *   `id`: `UUID` (Primary Key, Default: `gen_random_uuid()`)
    *   `name_en`: `VARCHAR(100)` (Not Null)
    *   `name_bn`: `VARCHAR(100)` (Not Null)
    *   `upazila`: `VARCHAR(100)` (Not Null)
    *   `district`: `VARCHAR(100)` (Not Null)
    *   `bkash_number`: `VARCHAR(15)` (Nullable)
    *   `nagad_number`: `VARCHAR(15)` (Nullable)
    *   `latitude`: `NUMERIC(9, 6)` (Nullable)
    *   `longitude`: `NUMERIC(9, 6)` (Nullable)
    *   `created_at`: `TIMESTAMP WITH TIME ZONE` (Default: `CURRENT_TIMESTAMP`)
*   **Constraints**: None.
*   **Indexes**: None.

### 2. `users`
*   **Purpose**: User account records managing authentication, roles, and administrative contexts.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `union_id`: `UUID` (Foreign Key, Not Null)
    *   `phone`: `VARCHAR(15)` (Not Null)
    *   `password_hash`: `VARCHAR(255)` (Not Null)
    *   `role`: `VARCHAR(30)` (Not Null)
    *   `is_blocked`: `BOOLEAN` (Default: `FALSE`)
    *   `created_at`: `TIMESTAMP WITH TIME ZONE` (Default: `CURRENT_TIMESTAMP`)
*   **Foreign Keys**:
    *   `union_id` References `unions(id)` ON DELETE RESTRICT
*   **Constraints**:
    *   `UNIQUE (phone)`
    *   `CHECK (role IN ('Citizen', 'SuperAdmin', 'UnionAdmin', 'ServiceOfficer', 'AgricultureOfficer', 'Moderator', 'ContentManager'))`
*   **Indexes**:
    *   `idx_users_phone` (Unique Index)
    *   `idx_users_role` (Standard B-Tree Index)
    *   `idx_users_union_id` (Standard B-Tree Index)

### 3. `profiles`
*   **Purpose**: Detailed demographic metadata for registered citizens.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `user_id`: `UUID` (Foreign Key, Not Null)
    *   `full_name_en`: `VARCHAR(150)` (Not Null)
    *   `full_name_bn`: `VARCHAR(150)` (Not Null)
    *   `nid`: `VARCHAR(17)` (Nullable)
    *   `brn`: `VARCHAR(17)` (Nullable)
    *   `date_of_birth`: `DATE` (Not Null)
    *   `ward_number`: `INTEGER` (Not Null)
    *   `village`: `VARCHAR(100)` (Not Null)
*   **Foreign Keys**:
    *   `user_id` References `users(id)` ON DELETE CASCADE
*   **Constraints**:
    *   `UNIQUE (user_id)`
    *   `UNIQUE (nid)`
    *   `UNIQUE (brn)`
    *   `CHECK (ward_number BETWEEN 1 AND 9)`
    *   `CHECK (nid IS NOT NULL OR brn IS NOT NULL)`
*   **Indexes**:
    *   `idx_profiles_nid` (Unique)
    *   `idx_profiles_brn` (Unique)

### 4. `service_forms`
*   **Purpose**: Configurable templates defining dynamic form inputs required for each service.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `union_id`: `UUID` (Foreign Key, Not Null)
    *   `title_en`: `VARCHAR(150)` (Not Null)
    *   `title_bn`: `VARCHAR(150)` (Not Null)
    *   `fee_amount`: `NUMERIC(10, 2)` (Default: `0.00`)
    *   `schema_definition`: `JSONB` (Not Null) -- Stores field list, validation rules, mandatory flags
    *   `is_active`: `BOOLEAN` (Default: `TRUE`)
    *   `created_at`: `TIMESTAMP WITH TIME ZONE` (Default: `CURRENT_TIMESTAMP`)
*   **Foreign Keys**:
    *   `union_id` References `unions(id)` ON DELETE CASCADE
*   **Constraints**:
    *   `CHECK (fee_amount >= 0)`
*   **Indexes**:
    *   `idx_service_forms_union`

### 5. `service_applications`
*   **Purpose**: Record of individual applications submitted by citizens.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `citizen_id`: `UUID` (Foreign Key, Not Null)
    *   `form_id`: `UUID` (Foreign Key, Not Null)
    *   `current_status`: `VARCHAR(30)` (Not Null)
    *   `submitted_values`: `JSONB` (Not Null) -- Maps user inputs to the schema definition
    *   `assigned_officer_id`: `UUID` (Foreign Key, Nullable)
    *   `created_at`: `TIMESTAMP WITH TIME ZONE` (Default: `CURRENT_TIMESTAMP`)
    *   `updated_at`: `TIMESTAMP WITH TIME ZONE` (Default: `CURRENT_TIMESTAMP`)
*   **Foreign Keys**:
    *   `citizen_id` References `users(id)` ON DELETE RESTRICT
    *   `form_id` References `service_forms(id)` ON DELETE RESTRICT
    *   `assigned_officer_id` References `users(id)` ON DELETE SET NULL
*   **Constraints**:
    *   `CHECK (current_status IN ('Submitted', 'Payment Pending', 'Payment Verification Pending', 'Payment Rejected', 'Under Review', 'Awaiting Signature', 'Approved', 'Rejected', 'Issued'))`
*   **Indexes**:
    *   `idx_applications_status`
    *   `idx_applications_citizen`
    *   `idx_applications_officer`

### 6. `application_status_history`
*   **Purpose**: Historical logging of status changes (state transitions) for auditing.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `application_id`: `UUID` (Foreign Key, Not Null)
    *   `old_status`: `VARCHAR(30)` (Nullable)
    *   `new_status`: `VARCHAR(30)` (Not Null)
    *   `comment`: `TEXT` (Nullable)
    *   `changed_by`: `UUID` (Foreign Key, Not Null)
    *   `changed_at`: `TIMESTAMP WITH TIME ZONE` (Default: `CURRENT_TIMESTAMP`)
*   **Foreign Keys**:
    *   `application_id` References `service_applications(id)` ON DELETE CASCADE
    *   `changed_by` References `users(id)` ON DELETE RESTRICT
*   **Constraints**: None.
*   **Indexes**:
    *   `idx_app_history_app_id`

### 7. `manual_payments`
*   **Purpose**: Log manual mobile money transactions for validation reviews.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `application_id`: `UUID` (Foreign Key, Not Null)
    *   `txid`: `VARCHAR(50)` (Not Null)
    *   `amount`: `NUMERIC(10, 2)` (Not Null)
    *   `provider`: `VARCHAR(15)` (Not Null)
    *   `screenshot_url`: `VARCHAR(255)` (Nullable)
    *   `status`: `VARCHAR(20)` (Not Null)
    *   `rejection_reason`: `TEXT` (Nullable)
    *   `verified_by`: `UUID` (Foreign Key, Nullable)
    *   `created_at`: `TIMESTAMP WITH TIME ZONE` (Default: `CURRENT_TIMESTAMP`)
    *   `verified_at`: `TIMESTAMP WITH TIME ZONE` (Nullable)
*   **Foreign Keys**:
    *   `application_id` References `service_applications(id)` ON DELETE CASCADE
    *   `verified_by` References `users(id)` ON DELETE SET NULL
*   **Constraints**:
    *   `UNIQUE (txid)`
    *   `CHECK (amount > 0)`
    *   `CHECK (provider IN ('bKash', 'Nagad'))`
    *   `CHECK (status IN ('Pending', 'Approved', 'Rejected'))`
*   **Indexes**:
    *   `idx_payments_txid` (Unique)
    *   `idx_payments_status`

### 8. `certificates`
*   **Purpose**: Metadata of signed and officially generated citizen certificates.
*   **Fields**:
    *   `id`: `UUID` (Primary Key) -- Embedded as validation identifier in verification URL
    *   `application_id`: `UUID` (Foreign Key, Not Null)
    *   `pdf_file_path`: `VARCHAR(255)` (Not Null)
    *   `issued_at`: `TIMESTAMP WITH TIME ZONE` (Default: `CURRENT_TIMESTAMP`)
    *   `is_revoked`: `BOOLEAN` (Default: `FALSE`)
    *   `revocation_reason`: `TEXT` (Nullable)
*   **Foreign Keys**:
    *   `application_id` References `service_applications(id)` ON DELETE RESTRICT
*   **Constraints**:
    *   `UNIQUE (application_id)`
*   **Indexes**: None (Primary query resolved on `id`).

### 9. `complaints`
*   **Purpose**: Track grievances reported by citizens.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `union_id`: `UUID` (Foreign Key, Not Null)
    *   `citizen_id`: `UUID` (Foreign Key, Nullable) -- Nullable to allow anonymous filings
    *   `title`: `VARCHAR(150)` (Not Null)
    *   `description`: `TEXT` (Not Null)
    *   `category`: `VARCHAR(50)` (Not Null)
    *   `photo_url`: `VARCHAR(255)` (Nullable)
    *   `is_anonymous`: `BOOLEAN` (Default: `FALSE`)
    *   `status`: `VARCHAR(20)` (Not Null)
    *   `created_at`: `TIMESTAMP WITH TIME ZONE` (Default: `CURRENT_TIMESTAMP`)
*   **Foreign Keys**:
    *   `union_id` References `unions(id)` ON DELETE CASCADE
    *   `citizen_id` References `users(id)` ON DELETE SET NULL
*   **Constraints**:
    *   `CHECK (status IN ('Received', 'Investigating', 'Resolved', 'Dismissed'))`
*   **Indexes**:
    *   `idx_complaints_union`
    *   `idx_complaints_status`

### 10. `shomaj_posts`
*   **Purpose**: Feed posts on the Shomaj community board.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `user_id`: `UUID` (Foreign Key, Not Null)
    *   `ward_number`: `INTEGER` (Not Null)
    *   `content`: `TEXT` (Not Null)
    *   `is_hidden`: `BOOLEAN` (Default: `FALSE`)
    *   `created_at`: `TIMESTAMP WITH TIME ZONE` (Default: `CURRENT_TIMESTAMP`)
*   **Foreign Keys**:
    *   `user_id` References `users(id)` ON DELETE CASCADE
*   **Constraints**:
    *   `CHECK (ward_number BETWEEN 1 AND 9)`
*   **Indexes**:
    *   `idx_shomaj_posts_ward`

### 11. `shomaj_comments`
*   **Purpose**: User comments under Shomaj posts.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `post_id`: `UUID` (Foreign Key, Not Null)
    *   `user_id`: `UUID` (Foreign Key, Not Null)
    *   `content`: `TEXT` (Not Null)
    *   `created_at`: `TIMESTAMP WITH TIME ZONE` (Default: `CURRENT_TIMESTAMP`)
*   **Foreign Keys**:
    *   `post_id` References `shomaj_posts(id)` ON DELETE CASCADE
    *   `user_id` References `users(id)` ON DELETE CASCADE
*   **Constraints**: None.
*   **Indexes**:
    *   `idx_shomaj_comments_post`

### 12. `appointments`
*   **Purpose**: Schedule advisory consultations with Agriculture Officers.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `farmer_id`: `UUID` (Foreign Key, Not Null)
    *   `officer_id`: `UUID` (Foreign Key, Not Null)
    *   `scheduled_at`: `TIMESTAMP WITH TIME ZONE` (Not Null)
    *   `status`: `VARCHAR(20)` (Not Null)
    *   `notes`: `TEXT` (Nullable)
    *   `created_at`: `TIMESTAMP WITH TIME ZONE` (Default: `CURRENT_TIMESTAMP`)
*   **Foreign Keys**:
    *   `farmer_id` References `users(id)` ON DELETE CASCADE
    *   `officer_id` References `users(id)` ON DELETE CASCADE
*   **Constraints**:
    *   `CHECK (status IN ('Booked', 'Confirmed', 'Completed', 'Cancelled'))`
*   **Indexes**:
    *   `idx_appointments_officer`
    *   `idx_appointments_schedule`

### 13. `announcements`
*   **Purpose**: Public union administrative notices.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `union_id`: `UUID` (Foreign Key, Not Null)
    *   `title_en`: `VARCHAR(150)` (Not Null)
    *   `title_bn`: `VARCHAR(150)` (Not Null)
    *   `body_en`: `TEXT` (Not Null)
    *   `body_bn`: `TEXT` (Not Null)
    *   `priority`: `VARCHAR(10)` (Default: `Normal`)
    *   `created_at`: `TIMESTAMP WITH TIME ZONE` (Default: `CURRENT_TIMESTAMP`)
*   **Foreign Keys**:
    *   `union_id` References `unions(id)` ON DELETE CASCADE
*   **Constraints**:
    *   `CHECK (priority IN ('Normal', 'Urgent'))`
*   **Indexes**:
    *   `idx_announcements_union`

### 14. `user_notifications`
*   **Purpose**: Real-time alert messages for individual citizen accounts.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `user_id`: `UUID` (Foreign Key, Not Null)
    *   `message_en`: `VARCHAR(255)` (Not Null)
    *   `message_bn`: `VARCHAR(255)` (Not Null)
    *   `redirect_url`: `VARCHAR(255)` (Nullable)
    *   `is_read`: `BOOLEAN` (Default: `FALSE`)
    *   `created_at`: `TIMESTAMP WITH TIME ZONE` (Default: `CURRENT_TIMESTAMP`)
*   **Foreign Keys**:
    *   `user_id` References `users(id)` ON DELETE CASCADE
*   **Constraints**: None.
*   **Indexes**:
    *   `idx_notifications_user_unread` (Filter index: `user_id` WHERE `is_read = FALSE`)

### 15. `ngos`
*   **Purpose**: NGO listing directory.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `union_id`: `UUID` (Foreign Key, Not Null)
    *   `name_en`: `VARCHAR(150)` (Not Null)
    *   `name_bn`: `VARCHAR(150)` (Not Null)
    *   `category`: `VARCHAR(50)` (Not Null)
    *   `contact_phone`: `VARCHAR(15)` (Nullable)
    *   `details_en`: `TEXT` (Nullable)
    *   `details_bn`: `TEXT` (Nullable)
*   **Foreign Keys**:
    *   `union_id` References `unions(id)` ON DELETE CASCADE
*   **Constraints**: None.
*   **Indexes**: None.

### 16. `events`
*   **Purpose**: Community meeting schedule registry.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `union_id`: `UUID` (Foreign Key, Not Null)
    *   `title_en`: `VARCHAR(150)` (Not Null)
    *   `title_bn`: `VARCHAR(150)` (Not Null)
    *   `description_en`: `TEXT` (Nullable)
    *   `description_bn`: `TEXT` (Nullable)
    *   `event_date`: `TIMESTAMP WITH TIME ZONE` (Not Null)
    *   `location`: `VARCHAR(200)` (Not Null)
*   **Foreign Keys**:
    *   `union_id` References `unions(id)` ON DELETE CASCADE
*   **Constraints**: None.
*   **Indexes**:
    *   `idx_events_date`

### 17. `polls`
*   **Purpose**: Public surveys and community polls.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `union_id`: `UUID` (Foreign Key, Not Null)
    *   `question_en`: `VARCHAR(255)` (Not Null)
    *   `question_bn`: `VARCHAR(255)` (Not Null)
    *   `expires_at`: `TIMESTAMP WITH TIME ZONE` (Not Null)
    *   `created_at`: `TIMESTAMP WITH TIME ZONE` (Default: `CURRENT_TIMESTAMP`)
*   **Foreign Keys**:
    *   `union_id` References `unions(id)` ON DELETE CASCADE
*   **Constraints**: None.
*   **Indexes**: None.

### 18. `poll_choices`
*   **Purpose**: Vote options belonging to surveys.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `poll_id`: `UUID` (Foreign Key, Not Null)
    *   `choice_en`: `VARCHAR(100)` (Not Null)
    *   `choice_bn`: `VARCHAR(100)` (Not Null)
*   **Foreign Keys**:
    *   `poll_id` References `polls(id)` ON DELETE CASCADE
*   **Constraints**: None.
*   **Indexes**: None.

### 19. `poll_votes`
*   **Purpose**: Enforce a strict "One vote per citizen per poll" constraint.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `poll_id`: `UUID` (Foreign Key, Not Null)
    *   `user_id`: `UUID` (Foreign Key, Not Null)
    *   `choice_id`: `UUID` (Foreign Key, Not Null)
    *   `created_at`: `TIMESTAMP WITH TIME ZONE` (Default: `CURRENT_TIMESTAMP`)
*   **Foreign Keys**:
    *   `poll_id` References `polls(id)` ON DELETE CASCADE
    *   `user_id` References `users(id)` ON DELETE CASCADE
    *   `choice_id` References `poll_choices(id)` ON DELETE CASCADE
*   **Constraints**:
    *   `UNIQUE (poll_id, user_id)` -- Prevents duplicate voting
*   **Indexes**: None (Primary query handled by unique index constraint).

### 20. `development_projects`
*   **Purpose**: Public project progress and budget trackers.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `union_id`: `UUID` (Foreign Key, Not Null)
    *   `title_en`: `VARCHAR(150)` (Not Null)
    *   `title_bn`: `VARCHAR(150)` (Not Null)
    *   `budget`: `NUMERIC(12, 2)` (Not Null)
    *   `spent_amount`: `NUMERIC(12, 2)` (Default: `0.00`)
    *   `progress_percentage`: `INTEGER` (Default: `0`)
    *   `contractor_name`: `VARCHAR(150)` (Nullable)
    *   `status`: `VARCHAR(20)` (Not Null)
*   **Foreign Keys**:
    *   `union_id` References `unions(id)` ON DELETE CASCADE
*   **Constraints**:
    *   `CHECK (progress_percentage BETWEEN 0 AND 100)`
    *   `CHECK (status IN ('Planning', 'Ongoing', 'Completed', 'Suspended'))`
*   **Indexes**: None.

### 21. `audit_logs`
*   **Purpose**: Global security and administrative audit trail.
*   **Fields**:
    *   `id`: `UUID` (Primary Key)
    *   `union_id`: `UUID` (Foreign Key, Nullable)
    *   `actor_id`: `UUID` (Foreign Key, Nullable)
    *   `action_type`: `VARCHAR(50)` (Not Null)
    *   `description`: `TEXT` (Not Null)
    *   `ip_address`: `VARCHAR(45)` (Nullable)
    *   `created_at`: `TIMESTAMP WITH TIME ZONE` (Default: `CURRENT_TIMESTAMP`)
*   **Foreign Keys**:
    *   `union_id` References `unions(id)` ON DELETE SET NULL
    *   `actor_id` References `users(id)` ON DELETE SET NULL
*   **Constraints**: None.
*   **Indexes**:
    *   `idx_audit_logs_created`
