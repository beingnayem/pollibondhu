# PolliBondhu User Journeys
## Detailed Step-by-Step System Workflows

This document outlines the end-to-end user journeys for the 16 core functional flows of the PolliBondhu platform. Each journey is mapped through user actions, system interface changes, backend routing, and database transitions.

---

### 1. Citizen Registration
*   **Actor**: Public User / Citizen
*   **Goal**: Create a secure, verified account linked to their local Union Parishad profile.
*   **Step-by-step**:
    1.  User navigates to the Registration page (`/register`).
    2.  User inputs: Full Name (English & Bangla), Mobile Number, Date of Birth, National ID (NID) or Birth Registration Number (BRN), Ward Number, and Password.
    3.  Frontend checks basic field validations (e.g., NID is 10 or 17 digits; phone number format matches Bangladesh operators).
    4.  Frontend submits a `POST /api/v1/auth/register` request containing the registration payload.
    5.  Backend checks the database for unique constraints (ensuring the Mobile, NID, and BRN are not already registered).
    6.  Backend hashes the password using `bcrypt` and creates a new row in the `users` table with the role `Citizen` and status `Active` (or `Pending Verification` if integrated with external NID API checks).
    7.  Backend responds with a `201 Created` status along with a secure authentication token.
    8.  Frontend automatically transitions the user to the local dashboard with a greeting notification.

---

### 2. Citizen Login
*   **Actor**: Registered Citizen
*   **Goal**: Authenticate and access private citizen features.
*   **Step-by-step**:
    1.  User opens the Login page (`/login`).
    2.  User enters their Mobile Number and Password.
    3.  Frontend sends a `POST /api/v1/auth/login` request.
    4.  Backend queries the `users` table for the matching Mobile Number.
    5.  If found, the backend verifies the user's password using `bcrypt.verify()`.
    6.  Backend generates a JSON Web Token (JWT) containing the user’s ID, role (`Citizen`), and `union_id`.
    7.  Backend responds with a `200 OK` status and the JWT.
    8.  Frontend stores the token securely in memory/cookie, sets the query client headers, and redirects the citizen to their dashboard homepage (`/dashboard`).

---

### 3. Shomaj Post
*   **Actor**: Verified Citizen
*   **Goal**: Post a community discussion thread on the Shomaj community board.
*   **Step-by-step**:
    1.  Citizen navigates to the Shomaj portal (`/shomaj`).
    2.  Citizen selects their local Ward board or general Union board.
    3.  Citizen inputs post text (e.g., asking for suggestions on local crop harvesting schedules or organizing a ward cleanup group).
    4.  Citizen clicks "Publish".
    5.  Frontend sends a `POST /api/v1/shomaj/posts` request with the JWT in the Authorization header.
    6.  Backend validates the citizen's token, checks that the post body is not empty, and inserts a record into the `shomaj_posts` table with the user's ID, post body, ward ID, and timestamp.
    7.  Backend returns a `201 Created` payload.
    8.  Frontend updates the local state and appends the post to the top of the feed with smooth micro-animations.

---

### 4. Problem Reporting
*   **Actor**: Citizen
*   **Goal**: Report a public hazard or infrastructure issue to local authorities.
*   **Step-by-step**:
    1.  Citizen visits the "Report a Problem" section (`/complaints/new`).
    2.  Citizen inputs: Title, Description, Category (e.g., Road Damage, Waste, Water Leakage).
    3.  Citizen attaches a photo of the issue (optional).
    4.  Citizen selects whether they want the report to be "Anonymous" (hides their name from public view).
    5.  Frontend validates the file type/size (maximum 5MB) and submits a `multipart/form-data` request via `POST /api/v1/complaints`.
    6.  Backend writes the uploaded file to persistent storage, references the file path, and creates a record in the `complaints` table with the initial status `Received` and `is_anonymous` flagged as true or false.
    7.  Backend returns a success response.
    8.  Frontend alerts the citizen that the complaint has been sent to moderation.

---

### 5. Citizen Service Application
*   **Actor**: Verified Citizen
*   **Goal**: Submit an application for an official document (e.g., Citizen Certificate).
*   **Step-by-step**:
    1.  Citizen browses the Services directory (`/services`) and selects "Citizen Certificate".
    2.  The application loads the dynamic form fields retrieved from the database schema configuration (e.g., Father's Name, Mother's Name, Ward, Permanent Address, and mandatory uploads like NID scan or land registration papers).
    3.  Citizen completes the fields, attaches the files, and submits the form.
    4.  Frontend validates that all mandatory schema fields are filled and submits details via `POST /api/v1/applications`.
    5.  Backend validates the submission against the active dynamic form schema, saves the dynamic details, and creates a record in the `service_applications` table with the state set to `Submitted`.
    6.  Frontend redirects the citizen to their "My Applications" dashboard page where the application is visible with a tracking workflow indicator.

---

### 6. Manual bKash/Nagad Payment
*   **Actor**: Citizen
*   **Goal**: Make a payment for services that require official union fees.
*   **Step-by-step**:
    1.  Citizen views an application whose status is set to `Payment Pending`.
    2.  The interface displays the Parishad's official bKash/Nagad numbers and the required fee amount (e.g., 100 BDT).
    3.  Citizen opens their mobile banking wallet (bKash/Nagad) on their personal phone.
    4.  Citizen performs a manual transaction (e.g., Cash Out / Send Money / Merchant Payment) to the Parishad's MFS number.
    5.  Citizen receives an SMS containing the transaction details, transaction amount, and unique Transaction ID (TXID).

---

### 7. TXID Submission
*   **Actor**: Citizen
*   **Goal**: Submit proof of manual payment to the Parishad for verification.
*   **Step-by-step**:
    1.  On the application details screen, the citizen clicks "Submit Payment Proof".
    2.  Citizen selects the MFS Provider (bKash/Nagad), inputs the exact Payment Amount, and copies/types the Transaction ID (TXID).
    3.  Citizen optionally uploads a screenshot of the payment confirmation message (optional, max 5MB).
    4.  Citizen clicks "Confirm Payment".
    5.  Frontend sends a `POST /api/v1/applications/{id}/pay` request.
    6.  Backend verifies that the TXID does not already exist in the database (preventing replay attacks) and updates the application state in the `service_applications` table to `Payment Verification Pending`.
    7.  Frontend updates the workflow dashboard tracker state to show "Awaiting Payment Verification".

---

### 8. Admin Payment Verification
*   **Actor**: Union Admin
*   **Goal**: Inspect and manually verify the bKash/Nagad transactions submitted by citizens.
*   **Step-by-step**:
    1.  Admin logs into the Admin Portal and navigates to the "Payment Verifications" tab.
    2.  Admin selects a pending verification row.
    3.  Admin reviews the citizen's name, requested service, payment amount, TXID, and the uploaded receipt screenshot.
    4.  Admin matches the details with the parishad's MFS statement logs.
    5.  Admin clicks:
        *   **Approve**: Frontend triggers `POST /api/v1/payments/{id}/verify` with status `approved`. Backend updates application state to `Awaiting Review`.
        *   **Reject**: Admin enters a rejection reason (e.g., "TXID not found on our account statement"). Frontend triggers `POST /api/v1/payments/{id}/verify` with status `rejected`. Backend updates state to `Payment Rejected`, saving the feedback.
    6.  The table updates dynamically, removing the verified application from the active queue.

---

### 9. Officer Review
*   **Actor**: Service Officer
*   **Goal**: Validate application forms and document attachments for correctness before issuance.
*   **Step-by-step**:
    1.  Service Officer logs in and filters the local queue for applications with the status `Awaiting Review`.
    2.  Officer opens a "Citizen Certificate" application.
    3.  Officer reviews the dynamic values (Father's Name, Ward, NID) and opens the attached document links.
    4.  Officer validates the records against local parishad database details.
    5.  If correct, Officer clicks "Recommend for Signature".
    6.  Frontend triggers a `POST /api/v1/applications/{id}/recommend` request.
    7.  Backend logs the recommendation action and updates the application state in the database to `Awaiting Signature`.
    8.  The application moves to the Union Admin/Chairman's review bucket.

---

### 10. Certificate Generation
*   **Actor**: Union Admin (Chairman)
*   **Goal**: Issue and sign the official citizen certificate.
*   **Step-by-step**:
    1.  Union Admin logs in and opens the "Awaiting Signature" queue.
    2.  Admin reviews the recommended application files and clicks "Issue Certificate".
    3.  Frontend sends a `POST /api/v1/applications/{id}/approve` request.
    4.  Backend updates the application state to `Approved`.
    5.  The backend's PDF Generation service triggers:
        *   It retrieves the citizen details and the union's official template (logo, signatures).
        *   It creates a unique validation landing link and generates a corresponding QR code.
        *   It renders a bilingual PDF document containing the QR code and digital signatures.
        *   It saves the PDF to persistent storage and records the document URL in the `certificates` table.
    6.  The citizen is notified that their certificate is ready for download.

---

### 11. QR Verification
*   **Actor**: External Validator (e.g., Bank Officer, Passport Office)
*   **Goal**: Verify that a physical or digital certificate is genuine and was officially issued.
*   **Step-by-step**:
    1.  The validator scans the QR code printed on the certificate using a mobile device camera.
    2.  The device opens the embedded verification URL: `https://pollibondhu.com/verify/certificate/{certificate_uuid}`.
    3.  The browser loads a public landing page (which does not require logging in).
    4.  Frontend triggers a `GET /api/v1/verify/certificate/{certificate_uuid}` request.
    5.  Backend queries the database for the matching certificate UUID, checking its status and linking it back to the approved service application.
    6.  Backend responds with the certificate details (e.g., Recipient Name, Father's Name, Certificate Type, Issue Date, Status `Issued`).
    7.  The landing page displays a green confirmation badge with the official Union Parishad Seal and matching citizen metadata.

---

### 12. Announcement
*   **Actor**: Content Manager
*   **Goal**: Publish an urgent administrative announcement (e.g., storm warning, vaccination drive).
*   **Step-by-step**:
    1.  Content Manager navigates to the "Announcements" section inside the admin portal.
    2.  Manager inputs: Title, Body text, Priority level (`Urgent` / `Normal`), and target Ward (or Union-wide).
    3.  Manager clicks "Publish".
    4.  Frontend triggers `POST /api/v1/announcements`.
    5.  Backend validates the Content Manager's token, writes the notice details to the `announcements` table, and schedules notification generation.
    6.  The announcement immediately updates on the public notice board ticker.

---

### 13. Notification Dispatch & Read
*   **Actor**: Backend System / Citizen
*   **Goal**: Notify citizens of events, notices, or status updates on their applications.
*   **Step-by-step**:
    1.  Backend registers a state change (e.g., an announcement is published, or a complaint status moves to `Resolved`).
    2.  The backend inserts a notification record into the `user_notifications` table linked to the target citizen’s user ID.
    3.  If the citizen is currently online, a WebSocket event triggers, updating the notification badge counter.
    4.  Citizen clicks on the Notification bell icon on their dashboard.
    5.  The dashboard displays the notifications feed.
    6.  Citizen clicks a notification card (e.g., "Your complaint about Ward 3 road repair is now resolved").
    7.  Frontend triggers a `PATCH /api/v1/notifications/{id}/read` to mark it as read.

---

### 14. Agriculture Appointment Booking
*   **Actor**: Citizen (Farmer)
*   **Goal**: Book an advisory appointment slot with the local Agriculture Officer.
*   **Step-by-step**:
    1.  Citizen visits the "Agriculture Portal" (`/agriculture`).
    2.  Citizen selects "Book Consultation".
    3.  Citizen selects an active Agriculture Officer and views their calendar of available dates and times.
    4.  Citizen selects an open slot (e.g., Tuesday at 11:30 AM) and inputs a brief query (e.g., "Rice leaf rust treatment advice").
    5.  Citizen clicks "Confirm Booking".
    6.  Frontend sends a `POST /api/v1/appointments` request.
    7.  Backend verifies that the slot is still free, books it in the `appointments` table with the status `Booked`, and assigns the officer ID.
    8.  The booked session appears on the citizen's upcoming dashboard appointments list.

---

### 15. Weather Viewing
*   **Actor**: Citizen
*   **Goal**: Inspect localized weather parameters without causing API rate limits on the backend.
*   **Step-by-step**:
    1.  Citizen opens their dashboard homepage.
    2.  The frontend issues a request to `GET /api/v1/weather`.
    3.  The backend interceptor checks if weather data for the Union's coordinates is cached in Redis (or in-memory).
    4.  *Cache Hit*: Backend returns the cached JSON data.
    5.  *Cache Miss*: Backend queries the external weather provider API (e.g., OpenWeatherMap), fetches the temperature, rain probability, and wind metrics, writes the JSON to the cache with a 3-hour TTL (Time-To-Live), and returns it to the client.
    6.  The citizen views a styled weather forecast widget indicating if today is suitable for crop harvesting.

---

### 16. NGO Discovery
*   **Actor**: Citizen / Public User
*   **Goal**: View active NGOs and charity directories operating within the Union Parishad.
*   **Step-by-step**:
    1.  User opens the "NGO Directory" tab (`/ngos`).
    2.  User inputs a search filter (e.g., "Education" or "Microfinance").
    3.  Frontend issues a query: `GET /api/v1/ngos?category=Microfinance`.
    4.  Backend queries the `ngos` table filtering by category and union.
    5.  Backend returns a list of matching NGOs including name, contact phone, and active wards.
    6.  Frontend renders the NGOs in a clean card layout with options to call the contacts directly.
