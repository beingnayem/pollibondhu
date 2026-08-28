# Entity Relationship Diagram (ERD) Specification
## Project: PolliBondhu (পল্লীবন্ধু) - Digital Union Parishad Platform

This document captures the complete Entity Relationship Diagram (ERD) for the PolliBondhu database schema. It maps all entities, key indices, and describes the exact cardinality and relational constraints of every connection.

---

## 1. Visual Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    unions ||--o{ users : "has registered"
    unions ||--o{ service_forms : "defines"
    unions ||--o{ complaints : "receives"
    unions ||--o{ announcements : "publishes"
    unions ||--o{ development_projects : "tracks"
    unions ||--o{ ngos : "contains"
    unions ||--o{ events : "organizes"
    unions ||--o{ polls : "conducts"
    unions ||--o{ audit_logs : "records log"

    users ||--|| profiles : "owns profile details"
    users ||--o{ shomaj_posts : "publishes posts"
    users ||--o{ shomaj_comments : "writes comments"
    users ||--o{ service_applications : "submits applications"
    users ||--o{ appointments : "books as farmer"
    users ||--o{ appointments : "manages as officer"
    users ||--o{ user_notifications : "receives alerts"
    users ||--o{ poll_votes : "casts vote"
    users ||--o{ audit_logs : "triggers action"

    shomaj_posts ||--o{ shomaj_comments : "contains"
    
    service_forms ||--o{ service_applications : "instantiated by"
    
    service_applications ||--o{ application_status_history : "logs transition history"
    service_applications ||--o| manual_payments : "verified via"
    service_applications ||--o| certificates : "results in"
    
    polls ||--|{ poll_choices : "contains options"
    polls ||--o{ poll_votes : "aggregates"
    poll_choices ||--o{ poll_votes : "referenced by"
```

---

## 2. Detailed Cardinality & Relationship Explanations

The database schema utilizes strict relational constraints to safeguard transaction processes. Below is the detailed cardinality map for the core entity domains:

### 2.1. Unions to Users & Profiles
*   **Relationship**: `unions` to `users` (One-to-Many)
    *   *Cardinality*: `1 : N`
    *   *Rule*: A Union Parishad (`unions`) can have many registered users (`users`) (citizens, staff, admins). However, each user must belong to exactly one Union Parishad. Deleting a Union is restricted (`ON DELETE RESTRICT`) if active users exist.
*   **Relationship**: `users` to `profiles` (One-to-One)
    *   *Cardinality*: `1 : 1`
    *   *Rule*: Every user record has exactly one associated demographic profile record containing NID/BRN details, address, and birth date. A profile cannot exist without a parent user, and deletes cascade (`ON DELETE CASCADE`).

### 2.2. Service Form Configurations, Applications, and Workflows
*   **Relationship**: `service_forms` to `service_applications` (One-to-Many)
    *   *Cardinality*: `1 : N`
    *   *Rule*: A service form template configuration (`service_forms`) can be applied to and instantiated by many citizen applications (`service_applications`). An active form cannot be deleted if applications refer to it.
*   **Relationship**: `users` to `service_applications` (One-to-Many)
    *   *Cardinality*: `1 : N`
    *   *Rule*: A citizen (`users`) can submit multiple service applications over time. Each application belongs to exactly one citizen.
*   **Relationship**: `service_applications` to `manual_payments` (One-to-Zero-or-One)
    *   *Cardinality*: `1 : 0..1`
    *   *Rule*: A service application may or may not require fee payments depending on its configuration. If a fee is required, the application is associated with exactly one manual transaction validation record (`manual_payments`).
*   **Relationship**: `service_applications` to `certificates` (One-to-Zero-or-One)
    *   *Cardinality*: `1 : 0..1`
    *   *Rule*: Upon approval, an application generates exactly one official digital certificate record containing the validation UUID and storage path. Rejected applications generate zero certificates.
*   **Relationship**: `service_applications` to `application_status_history` (One-to-Many)
    *   *Cardinality*: `1 : N`
    *   *Rule*: To support detailed workflow audits, each application maintains an ongoing, chronological log of status changes and comments.

### 2.3. Shomaj Community Feed
*   **Relationship**: `users` to `shomaj_posts` (One-to-Many)
    *   *Cardinality*: `1 : N`
    *   *Rule*: A citizen can write and share multiple community feed posts. Deleting a user profile cascades to delete their posts.
*   **Relationship**: `shomaj_posts` to `shomaj_comments` (One-to-Many)
    *   *Cardinality*: `1 : N`
    *   *Rule*: Each feed post can receive many comments from other community residents.
*   **Relationship**: `users` to `shomaj_comments` (One-to-Many)
    *   *Cardinality*: `1 : N`
    *   *Rule*: A citizen can comment on multiple Shomaj posts.

### 2.4. Public Complaints
*   **Relationship**: `users` to `complaints` (Zero-or-One to Many)
    *   *Cardinality*: `0..1 : N`
    *   *Rule*: A citizen can submit multiple complaints. If the citizen flags the complaint as anonymous, the `citizen_id` is set to NULL on public views, but the record is tracked locally in internal audit trails.

### 2.5. Agriculture Consultation Booking
*   **Relationship**: `users` (as Farmer) to `appointments` (One-to-Many)
    *   *Cardinality*: `1 : N`
    *   *Rule*: A citizen can book multiple calendar slots with agriculture officers over time.
*   **Relationship**: `users` (as Officer) to `appointments` (One-to-Many)
    *   *Cardinality*: `1 : N`
    *   *Rule*: An Agriculture Officer manages many booked slots on their console.

### 2.6. Public Announcements & Notifications
*   **Relationship**: `unions` to `announcements` (One-to-Many)
    *   *Cardinality*: `1 : N`
    *   *Rule*: A Union Parishad publishes many news alerts and warning banners.
*   **Relationship**: `users` to `user_notifications` (One-to-Many)
    *   *Cardinality*: `1 : N`
    *   *Rule*: A user has a private feed containing multiple notification alerts.

### 2.7. Polls & Surveys
*   **Relationship**: `polls` to `poll_choices` (One-to-Many)
    *   *Cardinality*: `1 : 1..N` (Must have at least one choice option)
    *   *Rule*: A survey poll contains multiple selectable text choices.
*   **Relationship**: `users` to `poll_votes` (One-to-Many)
    *   *Cardinality*: `1 : N`
    *   *Rule*: A user can vote in multiple active polls, but the database enforces a unique constraint `UNIQUE (poll_id, user_id)` to limit citizens to exactly one vote per poll.
