# LegacyHub

A premium AI-powered guidance platform that helps South African families organise everything that comes after the death of a loved one.

The MVP supports Supabase authentication, protected account routes, recovery-journey CRUD, South African ID validation, database-backed journey stages and tasks, family-member management, profile updates, a secure document vault, benefit discovery, saved Family Guide history, personalised recovery plans, reminders, data export and journey deletion. Signed-out visitors receive a clearly labelled, non-writing demo experience.

## Stack

React, Vite, TypeScript, Tailwind CSS, shadcn/ui conventions, Framer Motion, React Router, Recharts, Radix UI and Lucide Icons.

## Configuration

Copy `.env.example` to `.env.local` and supply the existing Supabase project's URL and publishable key:

```bash
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
```

Never expose a Supabase service-role key in the frontend. Database access is controlled by Row-Level Security.

## Development

```bash
npm install
npm run dev
```

## Fully local Supabase

The local stack is isolated from the hosted Supabase project. It uses Docker, disables email confirmation locally, applies the checked-in schema and exposes Supabase Studio and a local email inbox.

```bash
# Start the database, Auth, API, Storage, Studio and local email inbox
npm run supabase:start

# Create the local John Mokoena account and recovery journey
npm run supabase:seed-demo

# Start Vite with the local URL and publishable key injected automatically
npm run dev:local
```

Local services:

- App: `http://127.0.0.1:5173` (or the next available Vite port)
- Supabase Studio: `http://127.0.0.1:54323`
- Local email inbox: `http://127.0.0.1:54324`
- API: `http://127.0.0.1:54321`

Local demo credentials are intentionally non-sensitive and must never be used outside the local stack:

```text
Email: demo@legacyhub.local
Password: LegacyDemo123!
```

Use `npm run supabase:reset` to rebuild the local database from migrations, and `npm run supabase:stop` to stop the containers. The normal `npm run dev` command continues to use `.env.local` and the hosted project.

## Quality checks

```bash
npm run lint
npm run build
```

## MVP behaviour

- Sessions persist through Supabase Auth and are restored without flashing protected content.
- `/profile` redirects signed-out visitors to sign-in and returns them after authentication.
- Journey form drafts survive the authentication redirect in session storage.
- Signed-in users read and write `journeys`, `journey_stages`, `tasks`, `profiles`, `family_members`, `documents`, and `guide_messages` through Supabase and RLS.
- Private documents are stored in the `journey-documents` bucket, limited to PDF/JPG/PNG files up to 10 MB, and previewed with short-lived signed URLs.
- Benefit matches and institutional eligibility notes are explicitly labelled as demonstration guidance rather than live integrations.
- Demo mode never writes demonstration records to Supabase.
- Institutional timelines and Family Guide answers remain demonstration guidance, not live integrations or professional advice.
