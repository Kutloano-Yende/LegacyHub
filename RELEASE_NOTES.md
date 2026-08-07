# Release Notes

## v1.0.0 — Hackathon Edition

**Release date:** 7 August 2026

**Status:** Released on `main`

LegacyHub v1.0.0 delivers a polished, demo-ready recovery workspace for South African families navigating the practical responsibilities that follow a death.

## Release highlights

- A premium, responsive application shell and purpose-built authentication experience.
- One consistent John Mokoena demonstration case across every major product surface.
- Supabase email/password authentication with session restoration and safe redirects.
- Account-backed recovery journey creation, editing, loading, stage updates, and deletion.
- A complete nine-stage South African recovery timeline with automatic progress.
- Task create, complete/reopen, delete, due-date, overdue, and reminder interactions.
- Family-member create, edit, role assignment, delete, and validation.
- A private document vault with requirement tracking, categorisation, upload, preview, and deletion.
- Potential-benefit discovery and an in-app South African institution resource directory.
- A stage-aware scripted Family Guide with saved history and a generated recovery plan.
- Profile updates, case overview, JSON data export, and destructive-action confirmation.
- Explicit offline, loading, empty, validation, and degraded-service states.
- Lazy-loaded feature routes, reduced-motion support, and responsive navigation.

## Acceptance coverage

| User story | v1.0.0 result |
| --- | --- |
| US-001 Registration | Email/password registration, validation, confirmation state, onboarding redirect, Supabase Auth storage |
| US-002 Login | Credential errors, session restoration, sign-out, protected Profile route, safe redirects |
| US-003 Create Journey | Validated deceased details, Supabase insert, default-stage trigger, Dashboard handoff |
| US-004 Recovery Timeline | Nine chronological stages, current/completed/upcoming states, stage details |
| US-005 Complete Tasks | Add, toggle, delete, optimistic UI, authenticated persistence |
| US-006 Ask Guide | Conversational scripted guidance, stage context, suggested actions, saved history |
| US-007 Recovery Plan | Current-stage checklist, timeline slice, next action and documents |
| US-008 Upload Documents | PDF/JPEG/PNG upload, categories, status, private preview |
| US-009 Missing Documents | Missing-state cards, readiness percentage, Guide document response |
| US-010 Benefits | Category filters, eligibility context, required documents, explicit prototype labels |
| US-011 Resources | Search, categories, expandable in-app details |
| US-012 Family Members | Add, edit, roles, delete, validation and persistence |
| US-013 Dashboard | Progress, chart, next action, Guide recommendation, timeline context |
| US-014 Reminders | Due/overdue states, in-app reminders, dismiss interaction |
| US-015 Demo Mode | Instant John Mokoena case, populated product, interactive non-live data path |

## Data and security

- All live application tables use Row-Level Security.
- Child records are authorized through their parent journey owner.
- The `journey-documents` bucket is private, owner-namespaced, and limited to supported files up to 10 MB.
- Browser code uses only the Supabase publishable key.
- New-user and default-stage creation are enforced by database triggers.
- Demo Mode does not write demonstration data to Supabase.

## Demo package

The release ships with:

- A fully populated John Mokoena browser demo.
- A local account-backed John Mokoena seed script.
- A three-minute judge presentation script.
- User, architecture, and contributor documentation.
- Production screenshots for every major route in `docs/screenshots`.

Local-only account-backed credentials:

```text
Email: demo@legacyhub.local
Password: LegacyDemo123!
```

These credentials work only after starting and seeding the local Supabase stack. They are not production credentials.

## Verification

| Check | Result |
| --- | --- |
| `npm install` | Completed; the verification machine used Node 20.14 and displayed engine notices for dependencies whose supported baseline is Node 22 |
| `npm run lint` | Passed with zero warnings |
| `npm run build` | Passed: TypeScript project compilation and Vite production bundle |
| Production preview walkthrough | Passed across public, demo, and protected-route behavior |
| Browser console | No warnings or errors across the 11 captured routes |
| Screenshot package | Passed: 11 production captures at 1280 × 720 |
| Documentation links | Passed: all internal Markdown and screenshot paths resolve |

## Known limitations

- Family Guide answers are curated fixed scripts, not responses from a live AI model.
- Benefits and institutional statuses are demonstration data; there are no live Eskom, government, bank, fund, insurer, or property-system connections.
- Google and Microsoft sign-in buttons communicate unavailable prototype states; OAuth is not configured.
- Password reset is not implemented in this release.
- Family-member records do not yet send invitations or provide multi-account shared access.
- Reminders are in-app only; there is no email, SMS, WhatsApp, or push delivery.
- Preferences are visible read-only settings rows in this release.
- Demo task changes are session-only; selected demo stage, document, family, guide, and dismissal state use browser storage.
- Hosted account-backed behavior depends on valid environment variables and the checked-in migrations being applied to the target Supabase project.
- Vercel project access controls and production-domain promotion are managed outside the source repository.
- `npm audit` currently reports two high-severity entries associated with React Router's Server Components path. LegacyHub is a client-only SPA and does not enable React Server Components; track the upstream-compatible upgrade before a wider production launch.

## Upgrade notes

For an existing Supabase project, apply migrations in order:

1. `supabase/migrations/20260807000100_legacyhub_mvp.sql`
2. `supabase/migrations/20260807000200_complete_hackathon_mvp.sql`

Then configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the build environment. Never expose a service-role key.

## Recommended next steps

1. Add a cited, server-side AI adapter with safety evaluation and professional-escalation paths.
2. Complete OAuth, password recovery, and verified collaboration invitations.
3. Add institution connectors only with explicit consent and visible source timestamps.
4. Introduce observability, audit history, backups, and end-to-end automation for production operations.
5. Conduct legal, POPIA, accessibility, and security reviews before processing real family data.
