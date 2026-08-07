# LegacyHub — Design Reference

`prototype.html` is a self-contained, clickable specification for the LegacyHub visual identity
and product surfaces. Open it in any browser — no build step, no network access required.

## What it covers

| Surface | Hash route |
| --- | --- |
| Landing page | `#landing` |
| Create Recovery Journey | `#start` |
| Recovery Dashboard | `#dashboard` |
| Recovery Journey (the core experience) | `#journey` |
| AI Family Guide | `#guide` |
| Resources | `#resources` |
| Documents | `#documents` |
| Family circle | `#family` |
| Profile & settings | `#profile` |

## Design tokens

**Colour** — the primary is a deep blue-teal chosen for trust without corporate coldness.
Terracotta is an accent only: AI suggestions, the single call to action per screen, and the
active timeline node. Nothing else competes for it.

| Token | Light | Dark | Role |
| --- | --- | --- | --- |
| Harbor | `#1D3E52` | `#79A9BC` | Primary — nav, links, active states |
| Ember | `#BC7047` | `#DA9C6E` | Accent — AI, single CTA, active stage |
| Fynbos | `#5C7A52` | `#95B087` | Secondary — completion, success |
| Linen / Dusk | `#FAF8F4` | `#0F171B` | Background |
| Surface | `#FFFFFF` | `#172025` | Cards, elevated content |
| Ink | `#1E262A` | `#ECE6DA` | Primary text |

Dark mode is independently tuned, not an inversion — Harbor and Ember are lightened so they stay
legible on a dark ground rather than glowing.

**Type** — Fraunces for display (warm serif, used above 18px only), Manrope for all interface and
body text, IBM Plex Mono for anything that is technically a record: ID numbers, case references,
dates, durations. The mono is a deliberate echo of the official documents this product helps
families get through.

**Radius** — 8 / 12 / 16 / 22px. **Spacing** — 4px steps throughout.

## Notes for implementation

- Fonts are embedded as base64 `@font-face` data URIs so the file works offline. In the React app,
  load them normally.
- The AI Guide in this prototype is **scripted**, not a live model — canned replies keyed to the
  suggested questions. See the project README for the real integration plan.
- Every interaction shown is real: stage selection, checklist state, resource filtering, drawers,
  and the light/dark toggle all work.
