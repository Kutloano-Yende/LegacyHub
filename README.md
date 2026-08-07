# LegacyHub

> One guided journey through everything that comes after loss.

LegacyHub is a compassionate recovery workspace for South African families. It brings estate administration, funeral paperwork, benefits, insurance, property, family coordination, documents, and stage-aware guidance into one calm experience.

This repository contains **LegacyHub v1.0.0 — Hackathon Edition**: a production-built React frontend, a Supabase persistence layer, and a complete non-destructive John Mokoena demo.

> **Prototype notice:** institutional statuses, benefit matches, timelines, and Family Guide responses are demonstration guidance. LegacyHub does not currently query government, employer, fund, bank, insurer, or AI-provider systems, and it does not replace professional legal or financial advice.

## The problem

> “After a death, families must piece together burial arrangements, estate documents, policies and benefits across many institutions while grieving.”

The information exists, but it is fragmented across Home Affairs, the Master’s Office, employers, retirement funds, insurers, banks, SARS, the Deeds Office, and family records. LegacyHub turns that fragmented process into a visible journey: what is complete, what needs attention, which documents are missing, and what can happen in parallel.

## Features

- **Recovery Dashboard** — progress, stage distribution, tasks, reminders, documents, benefits, recent activity, family members, and the next recommended action.
- **Nine-stage Recovery Journey** — a chronological South African estate path from death registration through final distribution, with status controls and automatic progress.
- **Family Guide** — compassionate, stage-aware prototype responses, suggested questions, saved conversation history, and a generated recovery-plan checklist.
- **Secure Document Vault** — missing-document tracking, upload, preview, categorisation, and removal for PDF, JPEG, and PNG files up to 10 MB.
- **Potential Benefits** — clearly labelled demonstration checks for retirement, employer, insurance, government, and credit-linked benefits.
- **Institution Resources** — searchable guidance for Home Affairs, the Master’s Office, SARS, banks, retirement funds, insurers, the Deeds Office, and Legal Aid South Africa.
- **Family Workspace** — add, edit, assign roles to, and remove family members involved in a case.
- **Account and Case Management** — email/password authentication, session restoration, profile updates, case editing, JSON export, and journey deletion.
- **South African ID Validation** — checksum, date-of-birth, citizenship digit, date-of-death, province, and relationship validation.
- **Offline-friendly Demo Mode** — the fully populated John Mokoena case works without an account or Supabase write access.
- **Responsive and accessible UI** — keyboard focus states, semantic labels, reduced-motion support, loading states, empty states, and mobile navigation.

## Screenshots

| Landing page | Recovery Dashboard |
| --- | --- |
| ![LegacyHub landing page](docs/screenshots/01-landing.png) | ![John Mokoena recovery dashboard](docs/screenshots/05-dashboard.png) |

| Recovery Journey | Family Guide |
| --- | --- |
| ![Nine-stage recovery journey](docs/screenshots/06-recovery-journey.png) | ![Stage-aware Family Guide](docs/screenshots/07-family-guide.png) |

The complete production capture set is available in [`docs/screenshots`](docs/screenshots), including authentication, onboarding, Documents, Benefits, Resources, and Profile.

## Technology stack

| Layer | Technology |
| --- | --- |
| Application | React 18, TypeScript, Vite 6 |
| Styling | Tailwind CSS, shadcn/ui conventions, Radix UI |
| Motion | Framer Motion |
| Routing | React Router 7 with lazy-loaded routes |
| Data visualisation | Recharts |
| Icons | Lucide React |
| Typography | Fraunces, Manrope, IBM Plex Mono |
| Backend platform | Supabase Auth, Postgres, Storage, Row-Level Security |
| Deployment | Vercel SPA configuration |
| Quality | ESLint with zero-warning enforcement, TypeScript project build |

## Installation

### Prerequisites

- Node.js 22.13 or newer
- npm
- A Supabase project for account-backed mode, or Docker for the fully local stack

```bash
git clone https://github.com/Kutloano-Yende/LegacyHub.git
cd LegacyHub
npm install
cp .env.example .env.local
npm run dev
```

Configure `.env.local` with the existing Supabase project’s browser-safe credentials:

```dotenv
VITE_SUPABASE_URL="https://your-project.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="sb_publishable_..."
```

Never add a Supabase `service_role` key to a Vite environment file. All browser database access is constrained by checked-in Row-Level Security policies.

### Quality and production commands

```bash
npm run lint
npm run build
npm run preview
```

Vercel uses [`vercel.json`](vercel.json) to build `dist` and rewrite client-side routes to `index.html`.

## Demo Mode

Select **Experience the demo** on the sign-in screen, or open `/dashboard` while signed out. The experience loads a single consistent sample case:

| Field | Demonstration value |
| --- | --- |
| Deceased | John Mokoena, age 58 |
| Province | Gauteng |
| Employer | Eskom |
| Marital status | Married |
| Date of death | 2 August 2026 |
| Case reference | LH-2026-0802-JM |
| Current stage | Estate reported to the Master |

Demo interactions are stored only in the current browser where applicable. They do not create or modify Supabase records. The demo can be reset by starting it again from the authentication screen.

### Fully local account-backed demo

The local Supabase stack is isolated from the hosted project and requires Docker:

```bash
npm run supabase:start
npm run supabase:seed-demo
npm run dev:local
```

Local-only credentials:

```text
Email: demo@legacyhub.local
Password: LegacyDemo123!
```

Additional commands:

```bash
npm run supabase:reset
npm run supabase:stop
```

Local services default to:

- App: `http://127.0.0.1:5173`
- Supabase API: `http://127.0.0.1:54321`
- Supabase Studio: `http://127.0.0.1:54323`
- Local email inbox: `http://127.0.0.1:54324`

## Architecture

LegacyHub is a client-rendered single-page application. Feature pages consume focused React hooks, which select one of two data paths:

```mermaid
flowchart LR
    UI[Feature pages and reusable components] --> Hooks[Domain hooks]
    Hooks -->|Authenticated case| Supabase[Supabase Auth, Postgres and Storage]
    Hooks -->|Signed-out demo or unavailable service| Demo[Canonical demo data and browser storage]
    Supabase --> RLS[Owner-scoped RLS policies]
```

- Routes are code-split with `React.lazy` and rendered inside a shared application layout.
- `AuthProvider` restores Supabase sessions and exposes account actions.
- Domain hooks isolate journey, task, document, family, reminder, and guide-message persistence.
- Supabase triggers create user profiles and nine default stages.
- Private document objects are owner-namespaced and served through short-lived signed URLs.
- Demo mode uses the same page components while preventing live writes.

See [ARCHITECTURE.md](ARCHITECTURE.md) and [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md) for the complete technical reference.

## Documentation

- [Architecture](ARCHITECTURE.md)
- [Project structure](PROJECT_STRUCTURE.md)
- [User guide](USER_GUIDE.md)
- [Three-minute demo script](DEMO_SCRIPT.md)
- [Release notes](RELEASE_NOTES.md)

## Future roadmap

1. Replace scripted guidance with a server-side, retrieval-grounded AI adapter with citations and human-escalation guardrails.
2. Add encrypted document OCR, extraction, versioning, and structured document-to-task matching.
3. Add invitation delivery, collaborative permissions, audit history, and family activity notifications.
4. Introduce opt-in email, SMS, and WhatsApp reminders for statutory and family deadlines.
5. Build consent-based institution connectors for verified policy, benefit, and case-status checks.
6. Add multilingual guidance for South African families and complete formal accessibility certification.
7. Add operational monitoring, product analytics, backup procedures, and a production incident-response plan.

## Release

Current release: **v1.0.0 — Hackathon Edition**. See [RELEASE_NOTES.md](RELEASE_NOTES.md) for included capabilities, verification results, and known limitations.
