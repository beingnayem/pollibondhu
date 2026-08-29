# User Journeys

## Citizen service and certificate

1. Citizen registers or signs in, then lands on `/my-portal`.
2. Citizen opens `/services`, chooses an active form, fills its dynamic fields,
   and submits it.
3. The backend validates fields/documents, freezes the form schema, creates a
   tracking ID and history record, and selects payment status if a fee exists.
4. Citizen submits bKash/Nagad transaction information when required.
5. Authorized staff verify payment and progress application status.
6. On `Issued`, the citizen sees the certificate in the portal. `/certificates`
   also redirects to that portal for notification compatibility.
7. The portal preview loads a scannable QR image on demand. Certificate download
   renders the HTML design into a PDF with Furfuri branding, a logo watermark,
   embedded Bangla/signature fonts, the handwritten Abbas Mia and Koddus Ali
   signatures, and a QR URL from `PUBLIC_APP_URL`; no PDF or QR image is stored.
8. Anyone scans the QR and reaches `/verify-certificate?token=…`; the API
   returns public certificate validity data.

## Staff workflow

1. Staff login is routed to the admin dashboard based on role.
2. An authorized user opens Application Management, filters/searches records,
   opens the detail drawer, and sees citizen, snapshot, submitted values, and
   immutable history.
3. The user chooses an allowed status transition; the backend records it,
   writes audit data, and notifies the citizen.
4. Union administrators manage users, service templates, payment settings,
   announcements, directories, projects, and other permitted modules.

## Community and agriculture

Citizens can create Shomaj content, submit complaints, view events/directories,
and book agriculture consultations. Moderators, Agriculture Officers, and
Content Managers receive only the tools granted by their permissions.

## Language preference

1. The citizen or staff member selects বাংলা or English in the navigation.
2. The frontend saves the choice locally and updates the document language.
3. Shared navigation, home/About content, dashboards, and Shomaj static UI
   re-render in the selected language.
4. Where API records have English and Bangla fields, the interface selects the
   matching field and falls back safely when a translated field is absent.
5. Responsive layout rules wrap longer Bangla labels and keep overlays within
   the current viewport.
