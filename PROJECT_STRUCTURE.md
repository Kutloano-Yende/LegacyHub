# LegacyHub Project Structure

LegacyHub uses a feature-based React architecture. Product surfaces are isolated by domain, reusable UI lives under `components`, and persistence is accessed through focused hooks under `lib`.

## Repository tree

```text
LegacyHub/
├── docs/
│   └── screenshots/                  # Production route captures used by README
├── public/                           # Public static files
├── scripts/
│   ├── dev-local.mjs                 # Starts Vite with local Supabase credentials
│   ├── local-supabase-env.mjs        # Reads local Supabase CLI status
│   └── seed-local-demo.mjs           # Seeds local John Mokoena account and case
├── src/
│   ├── components/
│   │   ├── auth/
│   │   │   ├── auth-showcase.tsx     # Authentication illustration and trust panel
│   │   │   └── protected-route.tsx   # Session-aware route guard
│   │   ├── layout/
│   │   │   ├── app-layout.tsx        # Shared page chrome and route reset
│   │   │   └── navbar.tsx            # Marketing and application navigation
│   │   ├── shared/                    # Brand, banners, feedback, status, progress
│   │   └── ui/                        # Button, Card, Dialog, Input primitives
│   ├── data/
│   │   └── mock.ts                    # Canonical demo case and guidance datasets
│   ├── features/
│   │   ├── auth/                      # Registration and sign-in
│   │   ├── benefits/                  # Potential benefit discovery
│   │   ├── dashboard/                 # Case mission control
│   │   ├── documents/                 # Document vault
│   │   ├── guide/                     # Family Guide and recovery plan
│   │   ├── home/                      # Marketing landing page
│   │   ├── journey/                   # Onboarding and timeline
│   │   ├── profile/                   # Family, account, case controls
│   │   └── resources/                 # Institution search and detail
│   ├── lib/
│   │   ├── auth-context.ts            # Authentication context contract
│   │   ├── auth-provider.tsx          # Supabase session and account actions
│   │   ├── sa-id.ts                   # South African ID and date validation
│   │   ├── supabase.ts                # Optional client and database types
│   │   ├── use-documents.ts           # Vault persistence adapter
│   │   ├── use-family-members.ts      # Family-member persistence adapter
│   │   ├── use-guide-messages.ts      # Guide history persistence adapter
│   │   ├── use-journey.ts             # Journey and stage persistence adapter
│   │   ├── use-reminders.ts           # Derived reminders and dismissals
│   │   ├── use-tasks.ts               # Task persistence adapter
│   │   └── utils.ts                   # Shared class-name utilities
│   ├── App.tsx                        # Lazy route map and providers
│   ├── index.css                      # Fonts, Tailwind layers, global tokens
│   ├── main.tsx                       # Browser entry point
│   └── vite-env.d.ts                  # Typed Vite environment variables
├── supabase/
│   ├── migrations/
│   │   ├── 20260807000100_legacyhub_mvp.sql
│   │   └── 20260807000200_complete_hackathon_mvp.sql
│   ├── config.toml                    # Local Supabase services and Auth settings
│   └── seed.sql                       # SQL seed entry point
├── .env.example                       # Browser-safe Supabase variable template
├── .gitignore
├── ARCHITECTURE.md
├── DEMO_SCRIPT.md
├── PROJECT_STRUCTURE.md
├── README.md
├── RELEASE_NOTES.md
├── USER_GUIDE.md
├── eslint.config.js
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.ts
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
├── vercel.json
└── vite.config.ts
```

## Directory responsibilities

### `src/features`

Each folder owns a user-facing product area. Feature modules compose reusable components and domain hooks but do not create their own Supabase clients. This keeps rendering concerns separate from persistence decisions.

### `src/components`

- `ui` contains small reusable primitives.
- `shared` contains product-wide patterns and feedback.
- `layout` owns navigation and page chrome.
- `auth` contains authentication-specific structural components used by the route feature.

Components accept data and callbacks wherever practical. Application records are loaded through hooks rather than directly inside generic components.

### `src/lib`

`lib` is the application boundary layer:

- The Supabase module owns environment detection, client construction, row types, and friendly error mapping.
- Auth context owns global session state.
- Domain hooks translate Supabase rows into UI-facing records and choose the authenticated or demo path.
- The South African ID module keeps validation logic independent from form rendering.

### `src/data`

`mock.ts` is the canonical demonstration source. It contains one John Mokoena case, nine recovery stages, documents, benefits, notifications, institution resources, and recent activity. Feature pages import this data rather than duplicating demo identities or timelines.

### `supabase`

Migrations define the complete backend contract: tables, constraints, indexes, triggers, grants, RLS policies, the private document bucket, and Storage policies. `config.toml` makes the stack reproducible with the Supabase CLI and Docker.

### `scripts`

The local scripts deliberately avoid storing local credentials in committed environment files. They read the running Supabase stack and inject its public URL/key into a child Vite process or seed request.

## Architectural conventions

1. **One feature, one folder.** Add page-specific components beside their feature when they are not reused elsewhere.
2. **One persistence concern, one hook.** Keep Supabase queries, demo fallback, loading, and friendly errors together.
3. **No service-role credentials in the browser.** Authorization belongs in RLS and server-side integrations.
4. **Demo and live data share UI.** Avoid separate demo-only pages that can visually or behaviorally drift.
5. **Route-level code splitting.** Add new major routes with `React.lazy` and preserve the global Suspense fallback.
6. **Accessible primitives first.** Reuse Button, Dialog, Input, focus styles, semantic labels, and status roles.
7. **Explicit prototype boundaries.** Label static institution, benefit, and Family Guide content as demonstration guidance.
8. **No duplicated case facts.** Add consistent sample information to `src/data/mock.ts` or the local seed path.

## Adding a feature

1. Create a folder under `src/features/<feature>`.
2. Add reusable visual primitives only if an existing component does not cover the pattern.
3. If persistence is required, add a typed domain hook under `src/lib` and update Supabase migrations.
4. Define both authenticated and safe demo/degraded behavior.
5. Lazy-load the page in `src/App.tsx`.
6. Add navigation only when the feature is a primary product surface.
7. Include loading, empty, error, keyboard, and responsive states.
8. Run `npm run lint` and `npm run build`.
9. Update architecture, user, and release documentation when behavior changes.

## Data ownership map

| Product surface | Primary implementation | Persistence |
| --- | --- | --- |
| Authentication | `features/auth`, `auth-provider` | Supabase Auth and `profiles` |
| Recovery case | `features/journey`, `use-journey` | `journeys`, `journey_stages` |
| Dashboard tasks | `features/dashboard`, `use-tasks` | `tasks` |
| Documents | `features/documents`, `use-documents` | `documents`, Storage |
| Family | `features/profile`, `use-family-members` | `family_members` |
| Family Guide | `features/guide`, `use-guide-messages` | `guide_messages` and browser cache |
| Reminders | `features/dashboard`, `use-reminders` | Derived task state and browser dismissals |
| Benefits and Resources | Feature pages plus `data/mock.ts` | Static demonstration content |

## Build and deployment outputs

- `npm run build` runs TypeScript project compilation and writes the Vite production bundle to `dist`.
- `dist` is generated and should not be committed.
- Vercel serves `dist` and rewrites application paths to the SPA entry point.
- Production environment variables are managed by the deployment platform, not committed files.
