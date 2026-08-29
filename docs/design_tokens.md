# Design Tokens

Global tokens are defined in `frontend/src/index.css`. They support light and
dark theme values through surface, border, text, shadow, spacing, radius, and
transition variables.

| Purpose | Key variables |
| --- | --- |
| Surfaces | `--background`, `--surface`, `--surface-light`, `--surface-border` |
| Text | `--text-primary`, `--text-secondary`, `--text-tertiary` |
| Civic brand | `--primary`, `--primary-hover`, `--primary-light` |
| Status | `--success`, `--warning`, `--danger`, `--info` and light variants |
| Layout | `--radius-sm`, `--radius-md`, `--radius-lg`, `--shadow-sm`, `--shadow-lg` |

Payment instructions use a restrained civic palette: white surfaces, light mint
backgrounds, dark green text, government green primary actions, bKash pink only
for bKash identity, and Nagad orange only for Nagad identity. Do not put light
text on a light surface.
