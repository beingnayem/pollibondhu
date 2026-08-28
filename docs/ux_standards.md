# User Experience (UX) Standards & Guidelines
## Project: PolliBondhu (পল্লীবন্ধু) - Digital Union Parishad Platform

This document captures the formal UX standards for PolliBondhu. It establishes patterns for interactive states, validation, error handling, mobile responsiveness, and accessibility (a11y) to guarantee a consistent interface for citizens, officers, and administrators.

---

## 1. Loading & Skeleton Screens
To minimize perceived latency and prevent Cumulative Layout Shift (CLS), the system defines three loading patterns:

### 1.1. Inline Button Loading
*   *Behavior*: During submission operations (e.g. form submissions, transaction checks), the button transitions to a disabled state. The button text is replaced or accompanied by a spinning inline circle (e.g., standard Lucide Loader) to prevent multiple double-submits.
*   *Rule*: Touch targets must remain active and locked during the loading state.

### 1.2. Skeleton Indicators
*   *Behavior*: For high-latency fetches (e.g. loading tables, dashboard lists, weather data), the container area is populated with animated grey skeleton nodes matching the proportions of the expected cards/rows.
*   *CSS Animation*: Soft pulse transition (`opacity: 0.6` to `1` over `1.5s` loops).
*   *Rule*: Skeletons must reserve exact vertical layout heights to avoid page layout shifts when data arrives.

---

## 2. Empty States & Error Handling

### 2.1. Empty States
*   *Standard Pattern*: Centered vector icon (low-contrast grey/teal), followed by a Heading 4 (`H4`), a clear one-sentence description explaining *why* the view is empty, and a primary actionable Button.
*   *Contexts*:
    *   *Search/Filter Empty*: "No matches found" -> Button: "Reset Filters".
    *   *No Applications*: "No applications submitted yet" -> Button: "Apply for a Service".

### 2.2. Error Handling & Recovery
*   *Global Banner Alerts*: Displayed at the top of page containers in semantic red, explaining *what* failed (avoiding technical stack traces: show "Database connection issue, please check your network" instead of SQL errors).
*   *Action*: Must always include a "Retry Query" or "Refresh Page" button to initiate query invalidation.

---

## 3. Forms & Dynamic Inputs Validation

To make form validation accessible and reduce submission errors on mobile browsers, forms must adhere to the following rules:

*   **Validation Triggers**: Validation must execute `onBlur` (when the user leaves the input field) or dynamically `onChange` after an error has already been flagged, preventing premature error styling.
*   **Error Positioning**: Validation messages are displayed directly underneath the specific input field in semantic red (`#ef4444`).
*   **Disabled Submit Rules**: The form submit button must be disabled until all required fields are validated. If a submission occurs with empty fields, the viewport must auto-scroll to the first validation error.
*   **NID/BRN/Phone Format Validation**:
    *   NID: Exactly 10 or 17 digits.
    *   Phone: Must begin with `+8801` or `01` followed by 9 digits.

---

## 4. Confirmation Dialogs & Destructive Operations

To prevent accidental deletions of citizen data or incorrect certificate approvals, destructive actions must require explicit confirmation:

*   **Backdrop Filter**: Modals must utilize a dark overlay (`rgba(15, 23, 42, 0.4)`) with `backdrop-filter: blur(4px)`.
*   **Destructive Color Scheme**: Action buttons for irreversible actions (e.g. deleting a Shomaj post, rejecting an application) must use the `danger` color variant (crimson red).
*   **Verification Challenge**: High-risk administrative actions (such as deleting an audit log or deleting user profiles) must require the user to explicitly type a confirmation word (e.g., "DELETE" or the user's phone number) to enable the button.
*   **Implicit Close**: Modals must support dismissal when clicking the backdrop, pressing `Escape` on keyboards, or swiping down on mobile.

---

## 5. Success Notifications & Feedback

*   **Toasts (Dispatched actions)**: Non-disruptive, auto-expiring notifications appearing at the top-right (on desktop) or top-center (on mobile).
    *   *Duration*: Auto-dismiss after exactly `4000ms`.
    *   *Aesthetics*: Minimal border (`--border-success` or similar) with slide-in and slide-out CSS transitions.
*   **Success Pages (Completed workflows)**: Used for major accomplishments (e.g. submitting a certificate application or completing a bKash payment verification request). Renders a green verification checkmark, a confirmation code, and clear navigation buttons ("View Application Status" / "Return to Home").

---

## 6. Layout Navigation, Search, & Filters

### 6.1. Mobile Navigation
*   *Citizen view*: A sticky bottom navigation bar displaying core icons (Home, Services, Shomaj, Profile). Tap targets must be at least `48px` high.
*   *Admin view*: Collapsible left sidebar that slides out of view on tablet/mobile screens, triggered by a header hamburger menu button.

### 6.2. Pagination, Search, & Filters
*   *Debounced Search*: Text inputs for search queries must trigger queries with a `300ms` debounce delay to prevent rate-limiting the backend API on every keystroke.
*   *Mobile Filter Drawer*: Responsive filters collapse into a single "Filters" button on mobile, opening a full-screen drawer list rather than multiple wrap lists.
*   *Pagination Buttons*: Paginations must include standard "First/Last", "Prev/Next" buttons, hiding specific intermediate page numbers on small mobile screens to prevent text overlap.

---

## 7. Accessibility (a11y) & Dual-Language Standards

PolliBondhu prioritizes usability for rural demographics who may have limited technical literacy:

1.  **Dual-Language Persistence**: The language toggle (Bangla/English) must persist in `localStorage`. Transitioning pages must never reset the language selection.
2.  **Focus States**: All interactive components must show a visible outline ring (`--shadow-glow`) when navigated using keyboard tab keys. Never use `outline: none` without providing custom focus outlines.
3.  **Keyboard Control**: Custom modal dialogs and dropdown menus must support full keyboard navigation (`Tab` to move focus, `Enter`/`Space` to select, `Esc` to close).
4.  **ARIA Labels**: Dynamic widgets (such as the weather status window, dynamic application status sliders, or file upload areas) must have explicit `aria-label` and `aria-live="polite"` tags to ensure compatibility with screen readers.
