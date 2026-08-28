# Software Requirements Specification (SRS)
## Project: PolliBondhu (পল্লীবন্ধু) - Digital Union Parishad Platform

---

## 1. System Objective

PolliBondhu is a digital platform designed to modernize and streamline the services and administration of a Union Parishad (the lowest tier of local government in Bangladesh). It serves as a bridge between the local government administration and the rural community (citizens). The system aims to:
- Provide citizens with simple, dual-language (Bangla/English) access to public services and official certificates.
- Offer local administrators a digital workspace to manage dynamic service forms, approve certificate applications, review complaints, track development works, and collect demographic analytics.
- Foster local community engagement via the "Shomaj" portal, surveys, announcements, and events.
- Support local agriculture by connecting farmers with agriculture officers and presenting localized weather and cultivation insights.

---

## 2. Target Users & Personas

The system classifies users into three primary roles (with Role-Based Access Control):

1. **Citizen**: A resident of the Union Parishad. They can register, log in, submit applications, report complaints, participate in the local Shomaj community, check weather forecasts, search NGOs/emergency contacts, and vote in surveys/polls.
2. **Admin (Parishad Staff/Chairman)**: Local government administrators who manage dynamic service application forms, review and approve/reject applications, verify manual bKash/Nagad transactions, release announcements, track development projects, view system analytics, and audit log entries.
3. **Officer (Agriculture/Parishad Officers)**: Administrative or field officers (specifically Agriculture Officers) who can manage appointment slots, consult with citizens, update local agricultural guides, and review sector-specific problems.

---

## 3. Domain Modules

### 3.1. User Accounts & Management
- **Citizen registration**: Name, Date of Birth, National ID (NID) or Birth Registration Number (BRN), Phone Number, Ward Number, and Address.
- **Admin/Officer creation**: Managed by existing system administrators; cannot be registered publicly.
- **Session management**: Handled securely via JSON Web Tokens (JWT).

### 3.2. Shomaj Citizen Community
- A localized virtual hub for citizens within the same union or ward.
- Citizens can engage in local discussions, see general activities, and coordinates mutual aid or local community groups.

### 3.3. Citizen Government Services & Dynamic Forms
- A catalog of available civic services (e.g., Character Certificate, Inheritance Certificate, Trade License, Citizen Certificate).
- Admin-defined dynamic form schemas that let admins build inputs (text fields, file upload fields, select elements) dynamically per service.

### 3.4. Service Application Workflow
- A state-machine workflow that tracks citizens' applications through distinct states (e.g., `Submitted`, `Under Review`, `Payment Pending`, `Payment Verification Pending`, `Approved`, `Rejected`).
- Logs transition histories containing timestamp, actor, and comments.

### 3.5. Manual bKash/Nagad Payments
- Payment portal presenting the configured mobile financial services (MFS) cash-in or merchant numbers.
- Citizen inputs the Transaction ID (TXID), payment amount, selects the MFS type (bKash/Nagad), and optionally uploads a copy of the payment receipt/screenshot.
- Admin reviews the transaction, validates the TXID, and marks the payment as either `Verified` (moves the application forward) or `Rejected` (returns application to citizen with a rejection reason).

### 3.6. Certificate Generation & QR Verification
- Generates official, printer-friendly PDF certificates for approved service applications.
- Integrates a unique, system-verifiable QR code onto the PDF.
- A public verification route (`/verify/certificate/<id>`) that allows third-party checkers (banks, government agencies) to verify the authenticity of the certificate.

### 3.7. Complaints & Problem Reporting
- Citizens can report local issues (e.g., damaged roads, waste management, utility issues) with a title, description, category, and photo.
- Problems can be submitted publicly or anonymously.
- Parishad admins update progress statuses (e.g., `Received`, `In Investigation`, `Resolved`).

### 3.8. Announcements & Notifications
- Admins post general union announcements (emergency alerts, administrative notices).
- The platform delivers system notifications (e.g., status changes on applications, new complaints) to citizens via their dashboard.

### 3.9. Agriculture (Krishok) Portal
- Connects farmers with localized agricultural recommendations.
- Allows citizens to book consultation slots with regional Agriculture Officers.

### 3.10. Weather Integration
- Displays real-time weather forecasts relevant to the Union's location.
- Integrates weather provider APIs with a cache layer on the backend to avoid hitting external API rate-limits.

### 3.11. Directory Modules (NGOs & Emergency Contacts)
- A searchable directory of active local NGOs.
- A list of emergency contacts (police, fire services, hospitals, local government officers).

### 3.12. Local Events, Surveys & Polls
- Admin posts community events (meetings, development planning sessions).
- Surveys/polls enable the union parishad to gauge citizen opinions on community initiatives.

### 3.13. Development Project Tracking
- Public dashboard tracking local infrastructure projects (e.g., bridge repairs, school renovations). Shows budget, progress indicator, contractor, and current status.

### 3.14. Analytics & Audit Logs
- Admin dashboard displaying demographics, service delivery turnaround times, and complaint statistics.
- Strict backend audit logs capturing every administrative modification, user login event, and state transition.

---

## 4. Functional Requirements (FR)

### FR-1: Account & Profile Management
- **FR-1.1**: The system shall allow citizens to sign up with a unique Mobile Phone Number, National ID (NID) or Birth Registration Number (BRN), and dynamic proof-of-residence details.
- **FR-1.2**: The system shall enforce role-based access control (RBAC), dividing endpoints into Citizen, Officer, and Admin zones.

### FR-2: Shomaj Portal
- **FR-2.1**: The system shall restrict writing access to the Shomaj community portal to verified citizens of that Union Parishad.
- **FR-2.2**: The system shall allow citizens to view and post local discussions categorised by Wards.

### FR-3: Dynamic Form Engine & Service Applications
- **FR-3.1**: The system shall enable admins to construct schemas defining required inputs (text, numbers, attachments, dropdowns) for any individual service.
- **FR-3.2**: The system shall validate citizen inputs on the frontend and backend against the dynamic form schemas during submission.
- **FR-3.3**: Citizens shall be able to track the history and state transitions of their submitted service applications.

### FR-4: bKash/Nagad Payment Verification
- **FR-4.1**: The system shall display the parishad's configured manual payment numbers to citizens when an application moves to a payment-pending state.
- **FR-4.2**: The system shall require the citizen to input the transaction reference (TXID, amount, MFS provider) and optionally upload an image screenshot of the transaction.
- **FR-4.3**: The system shall provide admins with a dashboard to approve or reject manual payments. If rejected, the admin must provide an explicit rejection reason.

### FR-5: Certificate & QR Verification
- **FR-5.1**: Upon application approval, the system shall generate a secure PDF document representing the official certificate.
- **FR-5.2**: The system shall embed a scanable QR code on the certificate containing a secure verification URL.
- **FR-5.3**: A public verification endpoint shall query the database and return the certificate details (e.g., recipient name, certificate type, issue date, validation status) to verify authenticity without requiring authentication.

### FR-6: Complaint Management
- **FR-6.1**: Citizens shall be able to submit complaints with files/image uploads.
- **FR-6.2**: Citizens shall have the choice to submit a complaint anonymously, hiding their identity details from other citizens (and optionally from admins).

### FR-7: Local Weather & Agriculture
- **FR-7.1**: The backend shall cache weather reports retrieved from the weather API to limit third-party request frequencies.
- **FR-7.2**: Citizens shall be able to view slot schedules of local Agriculture Officers and book appointment sessions.

### FR-8: Surveys, Events & Projects
- **FR-8.1**: The system shall allow admins to create single-choice or multi-choice polls. Citizens are restricted to exactly one vote per poll.
- **FR-8.2**: The system shall support public tracking of local development initiatives, showing financial allocations and visual progress sliders.

---

## 5. Non-Functional Requirements (NFR)

### NFR-1: Security & Protection
- **NFR-1.1**: The database and backend application containers must run in an isolated internal network without direct public port mappings.
- **NFR-1.2**: All traffic must pass through the Nginx reverse proxy.
- **NFR-1.3**: Passwords must be hashed using `bcrypt` before storage.
- **NFR-1.4**: All API communication must be encrypted using TLS/HTTPS.
- **NFR-1.5**: The API must implement rate limiting on sensitive authentication and file upload endpoints.

### NFR-2: Performance & Scalability
- **NFR-2.1**: The API response time for cached read endpoints (such as weather) should not exceed 200ms under standard loads.
- **NFR-2.2**: The system shall support file uploads up to a maximum size of 5MB per attachment, and validate formats on both the client and server.

### NFR-3: Usability & Internationalization (i18n)
- **NFR-3.1**: The entire user interface must support toggling between Bangla and English languages dynamically.
- **NFR-3.2**: The interface layout must adopt a mobile-first, responsive design that works smoothly on low-end smartphones common in rural settings.

---

## 6. Business Rules (BR)

- **BR-1 (Manual Verification)**: Transaction IDs (TXIDs) are not verified automatically. Applications requiring fees remain locked in the payment review workflow state until an administrative staff checks and manually validates the transaction.
- **BR-2 (Duplicate Payments)**: The system shall reject manual payment submissions containing a TXID that already exists in the transaction history table to prevent replay attacks.
- **BR-3 (Citizen Verification)**: Citizens must belong to the Union Parishad to apply for certificates. Wards and residences are validated against the Union's master list or NID databases where applicable.
- **BR-4 (Dynamic Forms)**: An active application cannot have its dynamic form structure modified retroactively. The schema definition is versioned or snapshotted upon citizen submission.
- **BR-5 (Poll Constraint)**: A poll or survey is time-bounded. Votes cannot be cast after the poll closing date.

---

## 7. Ambiguities & Clarifications Needed

The following items are ambiguous in the current project brief and require specification before developer execution:

1. **Complaint Privacy & Access**:
   - *Ambiguity*: Should anonymous complaints hide the user's identity entirely (even from Admin logs), or only from public citizen dashboards?
   - *Recommendation*: Anonymous complaints should show the citizen details to union admins for investigation and security auditing, but obscure them from public interfaces.

2. **Weather API Caching Strategy**:
   - *Ambiguity*: What is the cache lifetime for weather forecasts? Do we fetch by district, sub-district (Upazila), or latitude/longitude coordinates?
   - *Recommendation*: Cache weather updates in Redis/memory for 3 hours, querying by the specific geographic coordinates of the Union Parishad building.

3. **Certificate QR Verification Lifetime**:
   - *Ambiguity*: Do generated certificate verification links expire? Can certificates be marked as revoked or expired?
   - *Recommendation*: Certificate links do not expire, but the verification landing page must display the certificate's current state (e.g., `Valid`, `Expired`, or `Revoked`).

4. **Dynamic Form File Upload Storage**:
   - *Ambiguity*: Where are dynamic form attachments stored? (Local disk storage, S3-compatible object storage, or DB byte arrays)?
   - *Recommendation*: Since Nginx and Docker compose are used, store attachments on a mounted persistent volume on the host system, with file references in the database, to avoid database bloat.

5. **Language Settings Persistence**:
   - *Ambiguity*: How should language choices persist?
   - *Recommendation*: Persist language state in `localStorage` on the frontend, and pass it in request headers (`Accept-Language`) for localizing backend validation messages.

---

## 8. Deployment Architecture

- **Sub-domains and Routing**:
  - Root Domain: `https://pollibondhu.com`
  - `/` → Serves React Single Page Application (SPA).
  - `/api/*` → Forwards queries to FastAPI application server.
- **Isolation Layout**:
  ```mermaid
  graph TD
      Client[Browser/Citizen] -->|HTTPS| Nginx[Nginx Reverse Proxy]
      subgraph Internal Docker Network
          Nginx -->|Route '/'| Frontend[React Vite container]
          Nginx -->|Route '/api/*'| Backend[FastAPI App container]
          Backend -->|Port 5432| DB[(PostgreSQL Database)]
          Backend -->|Port 6379| Cache[(Redis Cache)]
      end
      classDef private fill:#f9f,stroke:#33,stroke-width:2px;
      class DB,Cache,Backend,Frontend private;
  ```
