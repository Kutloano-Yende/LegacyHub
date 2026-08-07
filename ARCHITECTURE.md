# LegacyHub Architecture

This document describes the implemented architecture for **LegacyHub v1.0.0 — Hackathon Edition**. It distinguishes shipped behavior from future integration plans.

## System overview

LegacyHub is a React single-page application backed by Supabase. It has no custom application server in this release. Authenticated users work with owner-scoped Supabase records; signed-out visitors use the same screens through an isolated demonstration path.

```mermaid
flowchart TB
    Browser[Browser]
    Router[React Router and shared layout]
    Pages[Lazy-loaded feature pages]
    Hooks[Journey, tasks, documents, family, reminders, guide hooks]
    Demo[Mock data and browser storage]
    Auth[Supabase Auth]
    DB[(Supabase Postgres)]
    Storage[(Supabase Storage)]
    RLS[Row-Level Security]

    Browser --> Router --> Pages --> Hooks
    Hooks -->|No session or demo case| Demo
    Hooks -->|Authenticated user| Auth
    Hooks --> DB
    Hooks --> Storage
    Auth --> RLS
    RLS --> DB
    RLS --> Storage
```

## Frontend architecture

### Application composition

- `src/main.tsx` mounts the React application and browser router.
- `src/App.tsx` defines the route map, the authentication provider, and Suspense loading fallback.
- `src/components/layout/app-layout.tsx` provides navigation, network state, scroll restoration, and the landing footer.
- All major routes use `React.lazy`, keeping the initial bundle focused on the requested screen.
- Feature pages live under `src/features`; reusable primitives live under `src/components`.

### Route map

| Route | Surface | Access behavior |
| --- | --- | --- |
| `/` | Marketing landing page | Public |
| `/signin` | Sign in and Experience Demo | Public; redirects an existing session |
| `/signup` | Registration | Public; redirects an existing session |
| `/start` | Create or edit journey | Public form; authentication is required before a live save |
| `/dashboard` | Recovery mission control | Demo fallback or authenticated data |
| `/journey` | Nine-stage timeline | Demo fallback or authenticated data |
| `/guide` | Family Guide and recovery plan | Demo fallback or authenticated data |
| `/documents` | Document vault | Demo fallback or authenticated data |
| `/benefits` | Potential benefits | Demonstration benefit dataset |
| `/resources` | Institution resource directory | Public demonstration guidance |
| `/profile` | Family, account, and case settings | Protected; `?demo=1` permits explicit demo access |

Unknown paths redirect to `/`.

### Component boundaries

- **Shared layout:** `Navbar`, `NetworkBanner`, `DemoBanner`.
- **Reusable feedback:** loading skeletons, empty states, status badges, progress tracker.
- **UI primitives:** Button, Card, Input, and Dialog components following shadcn/ui composition conventions and Radix Dialog behavior.
- **Feature surfaces:** auth, home, dashboard, journey, guide, documents, benefits, resources, and profile.
- **Domain hooks:** one focused hook per persistent collection or interaction boundary.

### State and data flow

The application intentionally avoids a global store. Authentication is global context; domain state is loaded close to the page that owns it.

| Hook | Responsibility | Authenticated source | Demo/fallback source |
| --- | --- | --- | --- |
| `useJourney` | Active case and stage status | `journeys`, `journey_stages` | `demoCase`, `journeySteps`, local stage map |
| `useTasks` | Task create, toggle, delete | `tasks` | In-memory task collection |
| `useDocuments` | Requirements, upload, preview, delete | `documents`, Storage bucket | Mock requirements and browser metadata |
| `useFamilyMembers` | Family CRUD and roles | `family_members` | Browser storage |
| `useGuideMessages` | Conversation history | `guide_messages` plus local cache | Browser storage |
| `useReminders` | Derived due and overdue alerts | Current tasks | Demo reminders and dismissed IDs |

Mutations are optimistic where the interaction benefits from instant feedback. Failed persistent mutations either roll back or retain a local copy with a user-facing message.

### Design and accessibility

- Tailwind utilities implement the responsive design system.
- Fraunces carries editorial headings; Manrope carries interface text; IBM Plex Mono carries references, dates, and technical labels.
- Framer Motion handles route-surface reveals, chart progression, loading feedback, and calm micro-interactions.
- `prefers-reduced-motion` disables non-essential animation.
- Global visible focus styling, semantic labels, alert/status roles, keyboard-operable controls, and responsive navigation are included.

## Backend architecture

Supabase provides the backend capabilities for this MVP:

- **Auth:** email/password registration, sign-in, session refresh, and sign-out.
- **Postgres:** profiles, journeys, stages, tasks, family members, documents, and guide messages.
- **Storage:** private `journey-documents` bucket.
- **Database automation:** profile and default-stage triggers.
- **Authorization:** Row-Level Security on all application tables and owner-folder Storage policies.

There are no custom REST controllers or long-running backend services. The Supabase browser client calls the generated APIs directly using the publishable key; authorization remains in the database.

### Data model

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : has
    AUTH_USERS ||--o{ JOURNEYS : owns
    JOURNEYS ||--o{ JOURNEY_STAGES : contains
    JOURNEYS ||--o{ TASKS : contains
    JOURNEY_STAGES o|--o{ TASKS : groups
    JOURNEYS ||--o{ FAMILY_MEMBERS : involves
    JOURNEYS ||--o{ DOCUMENTS : stores
    JOURNEY_STAGES o|--o{ DOCUMENTS : supports
    JOURNEYS ||--o{ GUIDE_MESSAGES : records
```

| Table | Purpose | Important constraints |
| --- | --- | --- |
| `profiles` | Account display data | One row per Auth user |
| `journeys` | Deceased and case information | Valid province, date ordering, 13-digit ID, owner ID |
| `journey_stages` | Ordered recovery process | Unique position per journey; complete/current/upcoming |
| `tasks` | Family actions and due dates | Journey-scoped; optional stage link |
| `family_members` | Collaborator directory and role | Valid email; unique email per journey |
| `documents` | Vault metadata | Category/status checks; maximum recorded size 10 MB |
| `guide_messages` | Family Guide conversation | Guide/user role; 4,000-character limit |

### Database triggers

1. A new Supabase Auth user creates a matching `profiles` row.
2. A new journey creates nine ordered South African recovery stages, beginning with Death registered as the current stage.

The migrations are versioned in `supabase/migrations` and are safe to replay in a local Supabase stack.

## Supabase integration

`src/lib/supabase.ts` creates the browser client only when both required Vite variables are present. Missing configuration is treated as demo-only degraded mode rather than a fatal application error.

```dotenv
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
```

### Security boundaries

- The publishable key is intentionally available to the browser; no service-role credential is shipped.
- Every live record is scoped by `auth.uid()` through RLS.
- Child-table policies verify ownership through the related journey.
- Storage objects must be written beneath the authenticated user’s top-level folder.
- The document bucket is private and allows only PDF, JPEG, and PNG files up to 10 MB.
- Preview links are short-lived signed URLs generated on demand.
- Demo records never write to Supabase.

### Local development

`supabase/config.toml`, migrations, and `supabase/seed.sql` define the local project. `scripts/local-supabase-env.mjs` reads the running local credentials, `scripts/dev-local.mjs` injects them into Vite, and `scripts/seed-local-demo.mjs` creates the disposable John Mokoena account-backed case.

## Authentication flow

```mermaid
sequenceDiagram
    participant U as User
    participant A as React application
    participant S as Supabase Auth
    participant D as Supabase database

    A->>S: getSession on application start
    S-->>A: Session or signed-out state
    U->>A: Register with name, email, password
    A->>S: signUp with metadata and redirect URL
    S->>D: Trigger creates profile
    alt Email confirmation required
        S-->>A: No session; show confirmation state
    else Session issued
        S-->>A: Session
        A-->>U: Redirect to journey onboarding
    end
    U->>A: Sign in
    A->>S: signInWithPassword
    S-->>A: Persisted session
    A-->>U: Redirect to requested safe internal route
```

`AuthProvider` subscribes to authentication state changes and exposes registration, sign-in, sign-out, and profile update actions. `ProtectedRoute` waits for session restoration before deciding whether to render Profile or redirect to `/signin?next=...`. Redirect targets are restricted to internal paths.

The visual Google, Microsoft, and password-reset actions are explicitly marked unavailable in this prototype; they do not impersonate completed OAuth or recovery flows.

## AI integration design

### Implemented in v1.0.0

The Family Guide is a transparent scripted prototype:

- It derives the current recovery stage from the active journey.
- Suggested questions map to curated South African estate guidance.
- A fallback explains when a question is outside the fixed script.
- The recovery-plan panel uses current stage, next action, documents, and upcoming stages.
- Conversation history persists to `guide_messages` for authenticated cases and browser storage for demo/fallback use.
- Offline mode provides a deterministic journey-based response.

No third-party model is called, no model API key is present in the browser, and the UI labels responses as demonstration guidance.

### Intended production adapter

A production version should add a server-side AI boundary—preferably a Supabase Edge Function or dedicated service—that:

1. Accepts a minimum necessary case context and user question.
2. Retrieves approved, versioned South African source material.
3. Calls a model with structured safety and tool policies.
4. Returns a cited answer, confidence state, recommended actions, and escalation guidance.
5. Stores only consented conversation content with retention controls.
6. Refuses unsupported legal determinations and routes high-risk questions to qualified professionals.

Provider credentials must remain server-side. Institutional integrations and AI answers should never be represented as verified without a source and timestamp.

## Demo mode architecture

Demo mode is a first-class data path rather than a screenshot or separate application.

```mermaid
flowchart LR
    Entry[Experience the demo] --> Reset[Clear prior demo overrides]
    Reset --> Load[Load canonical John Mokoena case]
    Load --> Screens[Render normal feature pages]
    Screens --> Local[Store safe interactions in browser storage]
    Screens -. no writes .-> Supabase[(Supabase)]
```

- The canonical case is declared in `src/data/mock.ts` and reused across Dashboard, Journey, Guide, Documents, Benefits, Resources, and Profile.
- Stage changes, document metadata, family changes, message history, and dismissed reminders use namespaced browser keys where persistence is appropriate.
- Demo uploads use browser object URLs only; no sample file contains real personal content.
- Starting the demo again clears the known demo override keys and returns the case to its prepared presentation state.
- Network or Supabase failure does not prevent the core demo from rendering.

## Deployment architecture

Vite produces a static `dist` directory. Vercel serves static assets directly and rewrites non-asset routes to `index.html`, allowing React Router deep links and refreshes to resolve correctly. Supabase environment variables are injected at build time through the deployment environment.

## Architectural limitations

- Family Guide responses are scripted, not model-generated.
- Benefit and institution information is static demonstration content.
- Reminders are in-app and derived from tasks; there is no push, email, SMS, or WhatsApp delivery.
- Family member records do not send invitations or grant collaborative user access yet.
- Demo task additions and completions are intentionally session-only, while selected other demo interactions use browser storage.
- There is no custom observability, analytics, audit-log, or background-job service in this release.
- Hosted environments require the checked-in migrations to be applied and environment variables to be configured separately.
