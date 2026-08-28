# Domain Modules Architecture
## Project: PolliBondhu (পল্লীবন্ধু)

This document maps the modular domain boundaries of the PolliBondhu backend. It defines the responsibilities, entities, dependencies, public interfaces, and transaction events for each domain module.

---

## 1. Dependency Diagram (Ensuring No Circular Dependencies)

To maintain a clean database structure and testable codebase, the dependency graph is strictly unidirectional. Lower-level modules (e.g. Audit, RBAC) have zero dependencies, while high-level orchestration modules (e.g. Reports, Certificates) depend on the mid-tier operational domains.

```mermaid
graph TD
    Audit[1. Audit]
    RBAC[2. RBAC]
    
    Users[3. Users] --> RBAC
    Auth[4. Auth] --> Users
    
    Services[5. Services] --> Users
    Applications[6. Applications] --> Users
    Applications --> Services
    
    Payments[7. Payments] --> Applications
    Payments --> Users
    
    Certificates[8. Certificates] --> Applications
    
    Complaints[9. Complaints] --> Users
    Complaints --> Audit
    
    Shomaj[10. Shomaj] --> Users
    
    Notifications[11. Notifications] --> Users
    Announcements[12. Announcements] --> Users
    Announcements --> Notifications
    
    Weather[13. Weather]
    NGOs[14. NGOs] --> Users
    Events[15. Events] --> Users
    Surveys[16. Surveys] --> Users
    Projects[17. Projects] --> Users
    
    Reports[18. Reports] --> Applications
    Reports --> Complaints
    Reports --> Users
    
    %% Audit is referenced globally by all modules
    Applications -.-> Audit
    Payments -.-> Audit
    Certificates -.-> Audit
    
    classDef low fill:#f9f,stroke:#33,stroke-width:1px;
    classDef mid fill:#bbf,stroke:#33,stroke-width:1px;
    classDef high fill:#bfb,stroke:#33,stroke-width:1px;
    class Audit,RBAC,Weather low;
    class Users,Auth,Services,Notifications,NGOs mid;
    class Applications,Payments,Certificates,Complaints,Shomaj,Announcements,Events,Surveys,Projects,Reports high;
```

---

## 2. Module Specifications

### 2.1. Audit Module
*   **Responsibilities**: Provide system-wide logging of administrative actions, user authentication events, and data mutations.
*   **Entities**: `audit_logs`
*   **Dependencies**: None.
*   **Public Interfaces**:
    *   `log_action(db, actor_id, action_type, description, ip_address, extra_metadata)`
    *   `get_union_logs(db, union_id, skip, limit)`
*   **Events**: None.

### 2.2. RBAC Module
*   **Responsibilities**: Define security roles (Citizen, Super Admin, Union Admin, etc.) and permission mapping.
*   **Entities**: None (Static config/rules).
*   **Dependencies**: None.
*   **Public Interfaces**:
    *   `has_permission(role, permission_code) -> bool`
    *   `get_role_permissions(role) -> list[str]`

### 2.3. Users Module
*   **Responsibilities**: Manage citizen registry profiles, staff accounts, and residency data validations.
*   **Entities**: `users`, `profiles`, `unions`
*   **Dependencies**: `RBAC`
*   **Public Interfaces**:
    *   `create_citizen_user(db, payload) -> User`
    *   `get_user_by_id(db, user_id) -> User`
    *   `update_user_status(db, user_id, status)`

### 2.4. Auth Module
*   **Responsibilities**: User login, password hashing, and JWT creation/validation.
*   **Entities**: None.
*   **Dependencies**: `Users`
*   **Public Interfaces**:
    *   `authenticate_user(db, phone, password) -> User`
    *   `generate_access_token(user) -> str`
    *   `verify_jwt_token(token) -> dict`

### 2.5. Shomaj Module
*   **Responsibilities**: Community discussion boards restricted by Union and Ward.
*   **Entities**: `shomaj_posts`, `shomaj_comments`
*   **Dependencies**: `Users`
*   **Public Interfaces**:
    *   `create_post(db, author_id, text, ward_id) -> Post`
    *   `get_feed(db, union_id, ward_id, skip, limit)`
    *   `delete_post(db, post_id, actor_id)`

### 2.6. Complaints Module
*   **Responsibilities**: Enable citizens to file public or anonymous complaints and track progress.
*   **Entities**: `complaints`
*   **Dependencies**: `Users`, `Audit`
*   **Public Interfaces**:
    *   `submit_complaint(db, citizen_id, payload, file_path) -> Complaint`
    *   `update_complaint_status(db, complaint_id, status, actor_id) -> Complaint`
    *   `get_complaints_list(db, union_id, filter_status)`
*   **Events**:
    *   *Dispatched*: `ComplaintFiled` (triggers a notification to Moderators).

### 2.7. Services Module
*   **Responsibilities**: Design dynamic input form schemas for Union certificates and licenses.
*   **Entities**: `service_forms`
*   **Dependencies**: `Users`
*   **Public Interfaces**:
    *   `create_service_schema(db, union_id, payload) -> ServiceForm`
    *   `get_active_services(db, union_id) -> list[ServiceForm]`
    *   `validate_schema_payload(schema, data) -> bool`

### 2.8. Applications Module
*   **Responsibilities**: State machine management of citizens' civic certificate applications.
*   **Entities**: `service_applications`, `application_status_history`
*   **Dependencies**: `Users`, `Services`, `Audit`
*   **Public Interfaces**:
    *   `submit_application(db, citizen_id, form_id, data) -> Application`
    *   `transition_state(db, application_id, target_state, actor_id)`
    *   `get_application_details(db, application_id)`
*   **Events**:
    *   *Dispatched*: `ApplicationStateChanged` (notifies citizens).

### 2.9. Payments Module
*   **Responsibilities**: Register manual bKash/Nagad transactions and check unique Transaction IDs (TXIDs).
*   **Entities**: `manual_payments`
*   **Dependencies**: `Applications`, `Users`, `Audit`
*   **Public Interfaces**:
    *   `submit_txid(db, citizen_id, application_id, txid, amount, provider) -> Payment`
    *   `verify_payment(db, payment_id, is_approved, rejection_reason, actor_id) -> Payment`
*   **Events**:
    *   *Dispatched*: `PaymentVerified` (transitions application to `Awaiting Review`).
    *   *Dispatched*: `PaymentRejected` (transitions application to `Payment Rejected`).

### 2.10. Certificates Module
*   **Responsibilities**: Construct secure PDF certificates containing scanned QR validation codes.
*   **Entities**: `certificates`
*   **Dependencies**: `Applications`, `Audit`
*   **Public Interfaces**:
    *   `generate_certificate_pdf(db, application_id) -> Certificate`
    *   `verify_qr_code(db, certificate_uuid) -> dict`

### 2.11. Announcements Module
*   **Responsibilities**: Publish Union-wide notices and urgent notification banners.
*   **Entities**: `announcements`
*   **Dependencies**: `Users`, `Notifications`
*   **Public Interfaces**:
    *   `publish_announcement(db, publisher_id, title, body, priority) -> Announcement`
*   **Events**:
    *   *Dispatched*: `AnnouncementPublished` (broadcasts a Notification to all citizens).

### 2.12. Notifications Module
*   **Responsibilities**: Manage database user notifications and push live WebSocket updates.
*   **Entities**: `user_notifications`
*   **Dependencies**: `Users`
*   **Public Interfaces**:
    *   `dispatch_notification(db, recipient_id, message, link) -> Notification`
    *   `mark_notification_read(db, notification_id)`
    *   `register_websocket_channel(user_id, socket)`

### 2.13. Agriculture Module
*   **Responsibilities**: Connect citizens with region officers, slot calendars, and advise guides.
*   **Entities**: `appointments`, `agri_advisories`
*   **Dependencies**: `Users`
*   **Public Interfaces**:
    *   `create_appointment(db, farmer_id, officer_id, timeslot) -> Appointment`
    *   `update_appointment_state(db, appointment_id, status)`

### 2.14. Weather Module
*   **Responsibilities**: Local weather reports caching using Redis keys.
*   **Entities**: None (cached external queries).
*   **Dependencies**: None.
*   **Public Interfaces**:
    *   `get_cached_weather(db, union_id) -> dict`

### 2.15. NGOs Module
*   **Responsibilities**: Searchable NGO registration directories.
*   **Entities**: `ngos`
*   **Dependencies**: `Users`
*   **Public Interfaces**:
    *   `register_ngo(db, union_id, payload) -> NGO`

### 2.16. Events Module
*   **Responsibilities**: Union Parishad public gathering logs.
*   **Entities**: `events`
*   **Dependencies**: `Users`
*   **Public Interfaces**:
    *   `create_event(db, payload) -> Event`

### 2.17. Surveys Module
*   **Responsibilities**: Citizen polls and survey questions tracking.
*   **Entities**: `polls`, `poll_votes`
*   **Dependencies**: `Users`
*   **Public Interfaces**:
    *   `cast_vote(db, user_id, poll_id, choice_index)`

### 2.18. Projects Module
*   **Responsibilities**: Track local Union infrastructure budgets and completion progress.
*   **Entities**: `development_projects`
*   **Dependencies**: `Users`
*   **Public Interfaces**:
    *   `update_project_progress(db, project_id, percent, spent_amount)`

### 2.19. Reports Module
*   **Responsibilities**: Aggregate analytics charts regarding civic service delivery speeds and complaint rates.
*   **Entities**: None (analytical queries).
*   **Dependencies**: `Applications`, `Complaints`, `Users`
*   **Public Interfaces**:
    *   `generate_union_statistics(db, union_id) -> dict`
