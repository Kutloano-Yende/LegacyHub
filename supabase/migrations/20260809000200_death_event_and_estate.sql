-- Phase 2 & 3 — the two processes, modelled separately.
--
-- The core correction from the workflow audit: DEATH REGISTRATION and DECEASED
-- ESTATE ADMINISTRATION are distinct processes. Death registration produces a
-- death certificate (via Home Affairs / SAPS / a recognised undertaker / an SA
-- mission abroad). The estate is a separate thing administered under the Master
-- of the High Court.
--
-- LEGAL NOTE: the enum options below encode the reporting channels and estate
-- states named in the government/Justice guidance the product owner cited. They
-- are DATA OPTIONS, not legal assertions, and must be verified against the
-- Births and Deaths Registration Act 51 of 1992 and the Administration of
-- Estates Act 66 of 1965 before any of them is presented to a family as a rule.

/* ---------------- Death event ---------------- */

do $$ begin
  create type reporting_channel as enum (
    'home_affairs', 'saps', 'sa_mission_abroad', 'funeral_undertaker', 'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type death_notification_status as enum ('not_started', 'in_progress', 'registered');
exception when duplicate_object then null; end $$;

do $$ begin
  create type death_certificate_status as enum ('not_issued', 'abridged_issued', 'unabridged_issued');
exception when duplicate_object then null; end $$;

-- One death event per journey. Holds the death-registration facts the family
-- gathers before and during reporting; distinct from estate data.
create table if not exists public.death_event (
  id                    uuid primary key default gen_random_uuid(),
  journey_id            uuid not null references public.journeys(id) on delete cascade unique,
  place_of_death        text,
  province              text,
  date_of_death         date,
  reported_by           text,
  reporting_channel     reporting_channel,
  funeral_undertaker    text,
  notification_status   death_notification_status not null default 'not_started',
  certificate_status    death_certificate_status  not null default 'not_issued',
  certificate_document_id uuid references public.documents(id) on delete set null,
  -- These two decide whether an estate must be reported at all, and by which
  -- path — so they gate the whole downstream process.
  has_will              boolean,
  has_known_assets      boolean,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

/* ---------------- Estate ---------------- */

do $$ begin
  create type will_status as enum ('unknown', 'testate', 'intestate');
exception when duplicate_object then null; end $$;

do $$ begin
  create type estate_marital_status as enum ('unknown', 'single', 'married', 'divorced', 'widowed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type estate_marital_regime as enum (
    'unknown', 'in_community', 'out_of_community_with_accrual',
    'out_of_community_without_accrual', 'not_applicable'
  );
exception when duplicate_object then null; end $$;

-- The estate state machine. This is the real spine the Executor and Master
-- portals will read; the flat journey_stages timeline sits alongside it.
do $$ begin
  create type estate_status as enum (
    'identified', 'reported', 'under_review', 'docs_requested',
    'accepted', 'representative_appointed', 'administration', 'distribution', 'finalised'
  );
exception when duplicate_object then null; end $$;

create table if not exists public.estate (
  id               uuid primary key default gen_random_uuid(),
  journey_id       uuid not null references public.journeys(id) on delete cascade unique,
  estate_reference text,
  estimated_value  numeric(14, 2),
  will_status      will_status           not null default 'unknown',
  marital_status   estate_marital_status not null default 'unknown',
  marital_regime   estate_marital_regime not null default 'unknown',
  -- The Master office with jurisdiction. Jurisdiction-aware routing is a later
  -- phase; for now this is a nullable pointer.
  master_office_id uuid references public.organizations(id) on delete set null,
  estate_status    estate_status not null default 'identified',
  reported_at      timestamptz,
  appointed_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists estate_journey_idx      on public.estate(journey_id);
create index if not exists death_event_journey_idx on public.death_event(journey_id);

/* ---------------- Row level security ---------------- */
-- Family-owned, reached through the journey. No Master-level widening here — the
-- estate-shaped Master view is a separate, deliberately-tested phase.

alter table public.death_event enable row level security;
alter table public.estate      enable row level security;

create policy "death_event readable"  on public.death_event for select to authenticated using (public.can_access_journey(journey_id));
create policy "death_event writable"  on public.death_event for insert to authenticated with check (public.can_access_journey(journey_id));
create policy "death_event updatable" on public.death_event for update to authenticated using (public.can_access_journey(journey_id)) with check (public.can_access_journey(journey_id));

create policy "estate readable"  on public.estate for select to authenticated using (public.can_access_journey(journey_id));
create policy "estate writable"  on public.estate for insert to authenticated with check (public.can_access_journey(journey_id));
create policy "estate updatable" on public.estate for update to authenticated using (public.can_access_journey(journey_id)) with check (public.can_access_journey(journey_id));

/* ---------------- Seed rows for existing journeys ---------------- */
-- So the current demo (Thabo Nkosi) and any real journeys have a death_event and
-- an estate to read, rather than a null the UI would have to special-case.

insert into public.death_event (journey_id, province, date_of_death)
select j.id, j.province, j.date_of_death from public.journeys j
where not exists (select 1 from public.death_event d where d.journey_id = j.id);

insert into public.estate (journey_id, estate_reference)
select j.id, 'EST-' || to_char(j.date_of_death, 'YYYY') || '-' || upper(substr(j.id::text, 1, 4))
from public.journeys j
where not exists (select 1 from public.estate e where e.journey_id = j.id);
