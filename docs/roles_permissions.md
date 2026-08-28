# Role and Permission Architecture
## Project: PolliBondhu (পল্লীবন্ধু)

This document formally defines the Role-Based Access Control (RBAC) structure, permissions, module accessibility boundaries, and the functional permission matrix for the PolliBondhu platform.

---

## 1. Roles Definition and Scope

The system enforces a hierarchical and functional RBAC system with seven distinct roles:

```mermaid
graph TD
    SuperAdmin[Super Admin - Global Scope] -->|Creates/Manages| UnionAdmin[Union Admin - Union Scope]
    UnionAdmin -->|Manages Staff| ServiceOfficer[Service Officer]
    UnionAdmin -->|Manages Staff| AgriOfficer[Agriculture Officer]
    UnionAdmin -->|Manages Staff| Moderator[Moderator]
    UnionAdmin -->|Manages Staff| ContentManager[Content Manager]
    UnionAdmin -->|Manages Citizens| Citizen[Citizen]
```

### 1.1. Citizen
*   **Scope**: Personal account, public resources, and local ward forums.
*   **Responsibilities**: Applying for civic certificates, participating in the Shomaj community board, submitting public/anonymous complaints, booking consultations, and voting in public polls.
*   **Accessible Modules**:
    *   `Profile`: Read/write personal details (NID, BRN, phone number, address).
    *   `Applications`: Create applications, read own application history, upload dynamic form files.
    *   `Payments`: Submit manual payment transaction references (TXID, amount, screenshot) for own applications.
    *   `Shomaj`: Post discussions, read local ward activity, comment.
    *   `Complaints`: Submit complaints (with photo attachments), toggle anonymity.
    *   `Agriculture`: View consultations slots, book appointments with local officers.
    *   `Directories/Weather`: Read-only access to local NGOs, emergencies list, and cached weather.
    *   `Events/Surveys`: Read public announcements, vote on active polls.
*   **Restricted Actions**:
    *   Cannot access administrative dashboards.
    *   Cannot view or search other citizens' data or application histories.
    *   Cannot verify payments or approve certificates.
    *   Cannot moderate other users' Shomaj posts.

### 1.2. Super Admin
*   **Scope**: Global system-wide (all Union Parishads).
*   **Responsibilities**: Technical operations, Union Parishad registration, provisioning Union Admin accounts, system-wide configuration, and inspecting global security audit logs.
*   **Accessible Modules**:
    *   `Parishad Management`: CRUD on Union entities (e.g. register a new Union Parishad).
    *   `System Settings`: Configure system boundaries, max file upload size rules, rate limit limits.
    *   `User Provisioning`: CRUD on Union Admin accounts.
    *   `Global Audits`: Read system-wide audit logs and database transaction logs.
*   **Restricted Actions**:
    *   None. (System-wide root access).

### 1.3. Union Admin
*   **Scope**: Specific Union Parishad (local municipality scope).
*   **Responsibilities**: Complete administrative control over a single Union, building dynamic service forms, reviewing and verifying manual payments, final certificate approval, local staff management, and viewing local audit trails.
*   **Accessible Modules**:
    *   `Local User Management`: Manage local citizens, assign roles to staff (Service Officers, Agri Officers, Content Managers, Moderators).
    *   `Service Configurations`: Create/update dynamic form schemas.
    *   `Application Operations`: Move application states, approve/reject certificates.
    *   `Payment Verification`: Verify manual bKash/Nagad transactions (TXID check).
    *   `Local Auditing`: View audit logs originating within the local Union.
    *   `Shomaj Moderation`: Full moderation override on local Shomaj threads.
*   **Restricted Actions**:
    *   Cannot view or modify data belonging to other Union Parishads.
    *   Cannot create or configure system-wide settings or edit other Union Admins.

### 1.4. Service Officer
*   **Scope**: Service applications under review in the local Union.
*   **Responsibilities**: Validating applicant dynamic form files, moving applications to verification stages, and preparing draft certificates for final Admin signature.
*   **Accessible Modules**:
    *   `Application Review`: Read submitted applications, inspect files, recommend approval or rejection (assigns status to `Under Review` or `Awaiting Signature`).
    *   `Certificates`: Generate draft PDF certificates.
*   **Restricted Actions**:
    *   Cannot verify payments or mark payment tasks as `Verified` (must be done by Union Admin).
    *   Cannot perform final certificate issuance or sign off on certificates.
    *   Cannot modify dynamic form schema designs.

### 1.5. Agriculture Officer
*   **Scope**: Agricultural advisory and appointments in the local Union.
*   **Responsibilities**: Answering farmers' problems, managing consultation slots, and publishing localized crop advisory guides.
*   **Accessible Modules**:
    *   `Advisory Dashboard`: Read and reply to agricultural questions/complaints.
    *   `Appointment Slots`: Define open slots, accept/cancel citizen consultations.
    *   `Agri Notices`: Publish localized cultivation advice.
*   **Restricted Actions**:
    *   Cannot view general civic applications (e.g. character certificates or trade licenses).
    *   Cannot access financial payment verification dashboard.

### 1.6. Moderator
*   **Scope**: Public community spaces and complaints within the local Union.
*   **Responsibilities**: Moderating discussions on the Shomaj community board and classifying public complaints.
*   **Accessible Modules**:
    *   `Shomaj Board`: Flag posts, hide abusive content, delete inappropriate comments.
    *   `Complaints Hub`: Categorize reported complaints, assign priority flags, update public progress status.
*   **Restricted Actions**:
    *   Cannot view personal identifiers on anonymous complaints.
    *   Cannot access service applications or payment records.
    *   Cannot modify database structures or user roles.

### 1.7. Content Manager
*   **Scope**: Public-facing information updates in the local Union.
*   **Responsibilities**: Creating public announcements, scheduling parishad events, managing polls/surveys, and updating NGO directory logs.
*   **Accessible Modules**:
    *   `Announcements`: CRUD on Union notices and emergency banner warnings.
    *   `Events Manager`: Create community events, invite links.
    *   `Surveys & Polls`: Define surveys and active polls.
    *   `Directory Admin`: CRUD on local NGO listing and emergency contact directory.
    *   `Projects Tracker`: Update local development project status sliders and budgets.
*   **Restricted Actions**:
    *   Cannot access private citizen profiles.
    *   Cannot view dynamic form submissions or process applications.

---

## 2. Functional Permission Matrix

The following matrix maps modules and actions to the respective roles:

| Module / Action | Citizen | Super Admin | Union Admin | Service Officer | Agriculture Officer | Moderator | Content Manager |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **System Operations** | | | | | | | |
| Register a Union Parishad | ❌ | **Allowed** | ❌ | ❌ | ❌ | ❌ | ❌ |
| Create Union Admin | ❌ | **Allowed** | ❌ | ❌ | ❌ | ❌ | ❌ |
| View System Settings | ❌ | **Allowed** | ❌ | ❌ | ❌ | ❌ | ❌ |
| **User & Staff Management** | | | | | | | |
| CRUD Local Staff (Officers/Content) | ❌ | **Allowed** | **Allowed** | ❌ | ❌ | ❌ | ❌ |
| Block/Unblock Citizen Profiles | ❌ | **Allowed** | **Allowed** | ❌ | ❌ | ❌ | ❌ |
| **Civic Services & Forms** | | | | | | | |
| Create Dynamic Form Schema | ❌ | **Allowed** | **Allowed** | ❌ | ❌ | ❌ | ❌ |
| Apply for Civic Services | **Allowed** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Review Citizen Applications | ❌ | **Allowed** | **Allowed** | **Allowed** | ❌ | ❌ | ❌ |
| Recommend Application Status | ❌ | **Allowed** | **Allowed** | **Allowed** | ❌ | ❌ | ❌ |
| Approve/Issue final Certificate | ❌ | **Allowed** | **Allowed** | ❌ | ❌ | ❌ | ❌ |
| Verify Certificate via QR | **Public** | **Public** | **Public** | **Public** | **Public** | **Public** | **Public** |
| **Payments** | | | | | | | |
| Submit Manual MFS Payment TXID | **Own Only** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Verify Payment / TXID Audit | ❌ | **Allowed** | **Allowed** | ❌ | ❌ | ❌ | ❌ |
| **Shomaj Community** | | | | | | | |
| Post to Shomaj Feed | **Allowed** | **Allowed** | **Allowed** | ❌ | ❌ | ❌ | ❌ |
| Hide/Delete Shomaj Feed Posts | ❌ | **Allowed** | **Allowed** | ❌ | ❌ | **Allowed** | ❌ |
| **Complaints** | | | | | | | |
| File a Complaint | **Allowed** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Classify / Assign Status | ❌ | **Allowed** | **Allowed** | ❌ | ❌ | **Allowed** | ❌ |
| **Agriculture** | | | | | | | |
| Book Appointment Slot | **Allowed** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Manage Consultation Slots | ❌ | ❌ | **Allowed** | ❌ | **Allowed** | ❌ | ❌ |
| Publish advisory updates | ❌ | ❌ | **Allowed** | ❌ | **Allowed** | ❌ | ❌ |
| **Public Content & Directories** | | | | | | | |
| CRUD NGO / Emergency Directories | ❌ | **Allowed** | **Allowed** | ❌ | ❌ | ❌ | **Allowed** |
| CRUD Announcements / Events | ❌ | **Allowed** | **Allowed** | ❌ | ❌ | ❌ | **Allowed** |
| CRUD Surveys & Polls | ❌ | **Allowed** | **Allowed** | ❌ | ❌ | ❌ | **Allowed** |
| Vote on active Polls | **Allowed** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Development Projects** | | | | | | | |
| Read Project Status | **Public** | **Public** | **Public** | **Public** | **Public** | **Public** | **Public** |
| Update Project Sliders/Budgets | ❌ | **Allowed** | **Allowed** | ❌ | ❌ | ❌ | **Allowed** |
| **Audit Logs** | | | | | | | |
| Read System-wide Audit Log | ❌ | **Allowed** | ❌ | ❌ | ❌ | ❌ | ❌ |
| Read Union-specific Audit Log | ❌ | **Allowed** | **Allowed** | ❌ | ❌ | ❌ | ❌ |

---

## 3. Core Policy Rules (Business Rules for RBAC)

1.  **Principle of Least Privilege**: Staff (Service Officer, Agri Officer, Moderator, Content Manager) are blocked from accessing other staff modules. For example, a Service Officer cannot moderate a Shomaj board, and a Moderator cannot view service applications.
2.  **Explicit Union Isolation**: A Union Admin or local staff member has read/write permissions *only* for records carrying their specific `union_id`. Any cross-union query must trigger a `403 Forbidden` response from the backend.
3.  **Strict State Transition Ownership**: Only Union Admins can transition an application into `Approved` or `Rejected` states. Service Officers can only flag states such as `Under Review` or `Recommending Sign-off`.
4.  **Audit Trail Enforcement**: Every administrative authorization change (e.g. promoting a user to Service Officer) and state transition must write an entry to the `audit_logs` table containing the actor's ID, action description, timestamp, IP address, and previous state snapshot.
