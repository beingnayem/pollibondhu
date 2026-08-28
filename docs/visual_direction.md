# Visual Identity & Interface Design Direction
## Project: PolliBondhu (পল্লীবন্ধু) - Digital Union Parishad Platform

This document defines the visual identity guidelines, UI design language, and styling tokens for the PolliBondhu platform. It moves away from outdated, cluttered "Bootstrap-style" government templates, establishing a premium, modern, and professional civic interface tailored for Bangladesh.

---

## 1. Core Visual Goals

The design system is engineered around six visual principles:

```
  [Trust]             → Deep, solid primary tones conveying official security.
  [Community]         → Accessible layouts and collaborative card modules.
  [Gov Service]       → Authoritative typography, clear seals, and verifiability.
  [Modern Tech]       → Clean spacing, glassmorphic headers, and smooth transitions.
  [Rural Access]      → Mobile-first, low-bandwidth vectors, and high-contrast texts.
  [Professionalism]   → No arbitrary borders, consistent padding, and grid alignment.
```

---

## 2. Color Palette (Bangladesh-Inspired Premium Theme)

Instead of generic government greens and reds, PolliBondhu adopts a refined, curated palette representing Bangladesh's natural landscape and agricultural heritage:

### 2.1. Primary Colors
*   **Deep Emerald Green** (`#059669` / HSL `162, 85%, 26%`)
    *   *Meaning*: Represents the lush fields of Bangladesh, prosperity, and administrative trust.
    *   *Usage*: Brand header icons, primary call-to-actions (Buttons), active states.
*   **Golden Harvest / Amber** (`#d97706` / HSL `38, 92%, 50%`)
    *   *Meaning*: Represents golden rice fields ready for harvest, warmth, agriculture, and highlights.
    *   *Usage*: Warnings, notifications alerts, agricultural consultation cards, highlights.

### 2.2. Supporting Colors
*   **Teal / Cyan Accents** (`#0d9488` / HSL `174, 84%, 29%`)
    *   *Meaning*: Conveys modern digital transformation and clean public utilities.
    *   *Usage*: Info badges, category tags, link hovers.

### 2.3. Neutral Grounding Colors
*   **Background (Light)**: Slate 50 (`#f8fafc`). A cool off-white that reduces eye strain compared to pure white.
*   **Surface (Light)**: Pure White (`#ffffff`) for elevated container cards.
*   **Text (Light)**: Slate 900 (`#0f172a`) for headers and Slate 600 (`#475569`) for body text. Enforces a contrast ratio matching Web Content Accessibility Guidelines (WCAG) AAA rules.
*   **Background (Dark)**: Slate 900 (`#0f172a`) representing obsidian.
*   **Surface (Dark)**: Slate 800 (`#1e293b`).

---

## 3. Typography (Bilingual authoritative readability)

The fonts have been selected to ensure sharp legibility in both English characters and complex Bangla ligatures across multiple device sizes.

*   **Headings**: **Outfit** (Google Fonts)
    *   *Details*: Geometric sans-serif with a friendly yet authoritative character.
    *   *Aesthetics*: Semi-bold/bold weights with subtle negative letter-spacing (`-0.02em`) for premium headlines.
*   **Body Content**: **Inter** (Google Fonts)
    *   *Details*: Clean, highly legible typeface optimized for screens.
    *   *Aesthetics*: Excellent contrast and readability even on small, low-resolution smartphones common in rural settings.

---

## 4. UI Style Elements & Visual Tokens

### 4.1. Elevation & Depth
PolliBondhu avoids flat 2D designs. It uses subtle layers to group related actions:
*   **Cards**: Raised using a 1px border (`#e2e8f0` in light, `#334155` in dark) and a soft, low-opacity drop shadow (`--shadow-sm`).
*   **Active Hover**: Cards elevate slightly on focus/hover using custom transition curves (`transform: translateY(-2px)` with a smooth `--shadow-md` shadow expansion).
*   **Glassmorphic Headers**: Headers and modal panels utilize `backdrop-filter: blur(12px)` and translucent surfaces (`rgba(255,255,255,0.7)`) to provide context-depth during scrolling.

### 4.2. Borders & Rounding
Sharp 90-degree corners feel aggressive. Overly rounded corners look like toys. PolliBondhu adopts standard borders:
*   **Standard Containers/Cards**: `0.75rem` to `1rem` (`--radius-lg`) border-radius for a professional, civic feel.
*   **Input Fields & Buttons**: `0.5rem` (`--radius-md`) for quick usability.
*   **Status Badges**: Pill-shaped (`--radius-full`).

---

## 5. Components Style Guide

### 5.1. Buttons
*   *Primary*: Emerald background, solid white text, slight translate-up on hover, glowing focus shadow.
*   *Secondary*: Emerald outline, transparent background. Light green background fill on hover.
*   *Ghost*: Borderless, slate-colored text. Light grey background fill on hover.

### 5.2. Badges (Status States)
*   *Success (Approved/Verified)*: Soft green background, deep forest-green text.
*   *Warning (Pending/Review)*: Soft amber background, dark brown text.
*   *Danger (Rejected/Failed)*: Soft red background, deep crimson text.
*   *Info (Submitted/Underway)*: Soft blue background, deep navy text.

### 5.3. Input Fields
*   Borders transition from light grey to primary emerald green upon focus.
*   Focus applies a `box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.15)` ring to highlight active inputs without disrupting layout boundaries.

---

## 6. Rural Accessibility & Performance Directives

1.  **High Contrast Touch Targets**: Interactive items (buttons, links, form inputs) must have a minimum height/width of `48px` to support tap targets on various screen sizes.
2.  **No Bulky Media**: Avoid high-resolution photographs as page backgrounds. Utilize CSS gradients and SVG icons to keep initial page sizes under 1MB.
3.  **Visible Color schemes**: Ensure the application defaults to system preference modes, enabling users to read comfortably in both direct sunlight (light mode) and low-light evening environments (dark mode).
