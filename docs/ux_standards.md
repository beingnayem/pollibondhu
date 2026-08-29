# UX Standards

## Clear, reliable workflows

- Show a loading state while an API request is pending and a useful retryable
  message if it fails.
- Keep destructive or workflow-changing actions explicit and confirm them where
  appropriate.
- Preserve the citizen's current application context in tracking, payment, and
  certificate screens.
- Show only the ten latest applications on dashboards; list pages provide
  pagination for the full result set.

## Forms and management lists

- Labels must remain visible, and required fields must be apparent without
  relying on colour alone.
- Inputs use visible borders, readable placeholder text, and an obvious focus
  state.
- Search, filters, and refresh controls align with their fields and keep the
  same interaction order on narrow screens.
- Empty states explain what is missing and point to the next useful action.

## Accessibility and responsive use

- Use dark text on light surfaces and preserve sufficient contrast in both
  light and dark themes.
- Do not communicate status with colour alone; retain text and icons/badges.
- Keep tap targets practical for touch users and preserve keyboard focus.
- Tables or dense management content may scroll horizontally on small screens;
  do not hide essential data.
- English/Bangla switching must preserve layout. Long Bangla labels wrap within
  cards, action rows wrap instead of overlapping, and menus/modals stay inside
  the viewport.
- Use localized fields such as `title_bn` when Bangla is selected, falling back
  to the English field only when the localized value is unavailable.

## Certificates and payments

- Certificate pages are rendered into print-safe PDF files and remain readable
  when downloaded or printed. Noto Sans Bengali and Caveat are embedded in the
  PDF source. The QR code is a verification link, generated on demand rather
  than stored as an image; portal previews must show the actual QR, never a
  decorative placeholder.
- Payment method selection uses bKash and Nagad colours only as brand accents.
  Government-green actions, clear labels, and visible Transaction ID fields
  remain consistent across themes.
