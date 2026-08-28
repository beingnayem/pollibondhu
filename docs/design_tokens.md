# Centralized Design Tokens Specification
## Project: PolliBondhu (পল্লীবন্ধু) - Digital Union Parishad Platform

This document captures the formal Design Tokens for PolliBondhu. These tokens are implemented as **CSS Custom Properties (CSS Variables)** inside `index.css` for declarative styles, and are mirrored in **TypeScript Constants** for dynamic inline calculations and canvas renders.

---

## 1. Color Tokens

Colors are tailored to match the civic trust and landscape of Bangladesh. Each token supports light and dark themes.

| Token Name | Light Value | Dark Value | Purpose |
| :--- | :--- | :--- | :--- |
| `--color-primary` | `#059669` (Emerald 600) | `#34d399` (Emerald 400) | Core branding, primary buttons, active UI states. |
| `--color-primary-hover` | `#047857` (Emerald 700) | `#10b981` (Emerald 500) | Hover interactions on primary elements. |
| `--color-primary-light` | `#ecfdf5` (Emerald 50) | `#064e3b` (Emerald 900) | Translucent backdrops, soft highlights. |
| `--color-secondary` | `#d97706` (Amber 600) | `#fbbf24` (Amber 400) | Agricultural modules, secondary accent points. |
| `--color-secondary-hover`| `#b45309` (Amber 700) | `#f59e0b` (Amber 500) | Hover interactions on secondary elements. |
| `--color-success` | `#10b981` | `#34d399` | Positive confirmations, approved workflows. |
| `--color-warning` | `#f59e0b` | `#fbbf24` | Review statuses, pending payment reviews. |
| `--color-danger` | `#ef4444` | `#f87171` | Validations failures, rejected applications. |
| `--color-info` | `#3b82f6` | `#60a5fa` | General help info, notifications counts. |
| `--color-background` | `#f8fafc` (Slate 50) | `#0f172a` (Slate 900) | Main viewport background. |
| `--color-surface` | `#ffffff` | `#1e293b` (Slate 800) | Raised container cards, headers, dropdowns. |
| `--color-border` | `#e2e8f0` (Slate 200) | `#334155` (Slate 700) | Container outlines and table row divisions. |
| `--color-text-primary` | `#0f172a` (Slate 900) | `#f8fafc` (Slate 50) | High-contrast headers, labels. |
| `--color-text-secondary`| `#475569` (Slate 600) | `#cbd5e1` (Slate 300) | Body texts, descriptive labels. |
| `--color-text-tertiary` | `#94a3b8` (Slate 400) | `#64748b` (Slate 500) | Meta captions, disabled texts. |

---

## 2. Typography & Font Tokens

To ensure complex Bangla ligatures render without clipping, Bangla fonts are integrated with Outfit and Inter, resolving font alignment differences.

### 2.1. Font Families
*   **Default English & System Typography**:
    `--font-sans: 'Inter', system-ui, -apple-system, sans-serif;`
*   **Authoritative Headings**:
    `--font-heading: 'Outfit', system-ui, -apple-system, sans-serif;`
*   **Bangla Typography Fallback Stack**:
    `--font-bangla: 'Inter', 'Noto Sans Bengali', 'SolaimanLipi', 'Kalpurush', sans-serif;`

### 2.2. Scale (Rem-Based font sizes)
Root font-size transitions from `18px` on desktops to `16px` on mobile/tablets for optimum legibility.

| Token Name | Size (Rem) | Size (Px at 16px root) | Usage |
| :--- | :---: | :---: | :--- |
| `--font-xs` | `0.75rem` | `12px` | Captions, small badge texts |
| `--font-sm` | `0.875rem` | `14px` | Labels, details lists, sub-text |
| `--font-base` | `1rem` | `16px` | Standard body paragraphs |
| `--font-lg` | `1.125rem` | `18px` | Callouts, small headers |
| `--font-xl` | `1.25rem` | `20px` | Heading 4 (H4) |
| `--font-2xl` | `1.5rem` | `24px` | Heading 3 (H3) |
| `--font-3xl` | `2rem` | `32px` | Heading 2 (H2) |
| `--font-4xl` | `2.5rem` | `40px` | Heading 1 (H1) / Hero Title |

### 2.3. Line Heights (Unitless proportions)
*   `--lh-heading: 1.25` (tight, clean spacing for multi-line titles)
*   `--lh-body: 1.6` (generous spacing to enhance readability of paragraph texts)

---

## 3. Structural & Layout Tokens

### 3.1. Spacing Scale (4px-grid base)
Consistent margins and paddings prevent arbitrary layout alignment issues:
*   `--spacing-1: 0.25rem` (`4px`)
*   `--spacing-2: 0.5rem` (`8px`)
*   `--spacing-3: 0.75rem` (`12px`)
*   `--spacing-4: 1rem` (`16px`)
*   `--spacing-6: 1.5rem` (`24px`)
*   `--spacing-8: 2rem` (`32px`)
*   `--spacing-12: 3rem` (`48px`)

### 3.2. Border Radius
*   `--radius-sm: 0.375rem` (`6px`) -- Checkboxes, small tag badges.
*   `--radius-md: 0.5rem` (`8px`) -- Buttons, input forms, alerts.
*   `--radius-lg: 1rem` (`16px`) -- Elevated UI cards, dialogue boxes.
*   `--radius-full: 9999px` -- Pill status badges, profile avatars.

### 3.3. Shadows
*   `--shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05)`
*   `--shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)`
*   `--shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)`
*   `--shadow-glow: 0 0 15px rgba(5, 150, 105, 0.15)` -- Active primary focus indicators.

### 3.4. Breakpoints (Media Query limits)
*   `--breakpoint-sm: 640px` (Smartphones)
*   `--breakpoint-md: 768px` (Tablets)
*   `--breakpoint-lg: 1024px` (Laptops)
*   `--breakpoint-xl: 1280px` (Desktops)

---

## 4. Animation & Motion Principles

PolliBondhu utilizes subtle micro-animations to improve interaction feedback:
*   **Transition Timing**:
    *   `--transition-fast: 0.15s ease` -- Button color changes, dropdown toggles.
    *   `--transition-normal: 0.25s cubic-bezier(0.4, 0, 0.2, 1)` -- Card elevations, theme shifts.
    *   `--transition-slow: 0.4s cubic-bezier(0.4, 0, 0.2, 1)` -- Sidebar sliding transitions.
*   **Hover effect policy**: Buttons and cards elevate slightly up on hover:
    `transform: translateY(-1px);` (soft micro-animation).

---

## 5. TypeScript Mapping (For React usage)

To use these design tokens inside dynamic charting libraries, canvas generation, or inline styling calculations, import the following token map:

```typescript
// src/theme/tokens.ts

export const TOKENS = {
  colors: {
    primary: 'var(--primary)',
    primaryHover: 'var(--primary-hover)',
    secondary: 'var(--secondary)',
    success: 'var(--success)',
    warning: 'var(--warning)',
    danger: 'var(--danger)',
    info: 'var(--info)',
    background: 'var(--background)',
    surface: 'var(--surface)',
    textPrimary: 'var(--text-primary)',
    textSecondary: 'var(--text-secondary)'
  },
  spacing: {
    xs: 'var(--spacing-1)',   // 4px
    sm: 'var(--spacing-2)',   // 8px
    md: 'var(--spacing-4)',   // 16px
    lg: 'var(--spacing-6)',   // 24px
    xl: 'var(--spacing-8)'    // 32px
  },
  radius: {
    sm: 'var(--radius-sm)',
    md: 'var(--radius-md)',
    lg: 'var(--radius-lg)',
    full: 'var(--radius-full)'
  },
  shadows: {
    sm: 'var(--shadow-sm)',
    md: 'var(--shadow-md)',
    lg: 'var(--shadow-lg)',
    glow: 'var(--shadow-glow)'
  }
} as const;
```
By binding JS keys to the respective CSS variables (e.g. `'var(--primary)'`), values adapt automatically to system-level light/dark theme shifts in real-time.
