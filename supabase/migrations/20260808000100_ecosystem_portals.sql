-- Multi-portal ecosystem: institutions, submissions and the event spine.
--
-- These objects were applied to the hosted project during development but were
-- never captured here, so `supabase db reset` produced a schema the app could
-- not run against. This migration closes that gap.
--
-- Design principle: an institution never sees the estate. It sees a SUBMISSION —
-- a narrow slice carrying only what its own process requires. The subject's
-- details are COPIED onto the submission rather than joined from journeys, so a
-- future column on journeys cannot silently widen institutional access.

do $$ begin
  create type org_kind as enum (
    'home_affairs', 'masters_office', 'retirement_fund', 'insurer',
    'bank', 'employer', 'funeral_provider', 'conveyancer', 'attorney'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type submission_status as enum (
    'draft', 'submitted', 'reviewing', 'docs_requested', 'approved', 'rejected'
  );
exception when duplicate_object then null; end $$;

create table if not exists public.organizations (
  id               uuid primary key default gen_random_uuid(),
  kind             org_kind not null,
  name             text not null,
  province         text,
  reference_prefix text not null,
  created_at       timestamptz not null default now()
);

create table if not exists public.org_members (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organizations(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  full_name  text,
  is_admin   boolean not null default false,
  created_at timestamptz not null default now(),
  unique (org_id, user_id)
);

create table if not exists public.submissions (
  id           uuid primary key default gen_random_uuid(),
  journey_id   uuid not null references public.journeys(id) on delete cascade,
  org_id       uuid not null references public.organizations(id) on delete restrict,
  stage_id     uuid references public.journey_stages(id) on delete set null,
  submitted_by uuid references auth.users(id) on delete set null,
  reference    text not null unique,
  title        text not null,
  status       submission_status not null default 'submitted',

  -- Deliberately denormalised: the only personal details an officer can see.
  subject_name      text not null,
  subject_id_number text not null,
  subject_province  text not null,
  date_of_death     date not null,

  officer_note text,
  decided_by   uuid references auth.users(id) on delete set null,
  decided_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.submission_documents (
  id            uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions(id) on delete cascade,
  document_id   uuid references public.documents(id) on delete set null,
  name          text not null,
  created_at    timestamptz not null default now()
);

create table if not exists public.events (
  id            uuid primary key default gen_random_uuid(),
  journey_id    uuid not null references public.journeys(id) on delete cascade,
  submission_id uuid references public.submissions(id) on delete cascade,
  actor_id      uuid references auth.users(id) on delete set null,
  actor_label   text not null,
  kind          text not null,
  message       text not null,
  created_at    timestamptz not null default now()
);

create index if not exists org_members_user_idx     on public.org_members(user_id);
create index if not exists submissions_journey_idx  on public.submissions(journey_id);
create index if not exists submissions_org_idx      on public.submissions(org_id, status, created_at desc);
create index if not exists events_journey_idx       on public.events(journey_id, created_at desc);
create index if not exists sub_docs_submission_idx  on public.submission_documents(submission_id);

/* ---------------- Helper predicates ---------------- */

create or replace function public.is_org_member(o uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.org_members m
     where m.org_id = o and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.can_access_journey(j uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.journeys where id = j and owner_id = (select auth.uid()))
      or exists (select 1 from public.family_members where journey_id = j and user_id = (select auth.uid()));
$$;

revoke all on function public.is_org_member(uuid)        from public, anon;
revoke all on function public.can_access_journey(uuid)   from public, anon;
grant execute on function public.is_org_member(uuid)      to authenticated;
grant execute on function public.can_access_journey(uuid) to authenticated;

/* ---------------- Triggers ---------------- */

create or replace function public.assign_submission_reference()
returns trigger language plpgsql security definer set search_path = public as $$
declare prefix text;
begin
  if new.reference is null or new.reference = '' then
    select o.reference_prefix into prefix from public.organizations o where o.id = new.org_id;
    new.reference := prefix || '-' || to_char(now(), 'YYYY') || '-' ||
                     lpad((floor(random() * 9000) + 1000)::text, 4, '0');
  end if;
  return new;
end;
$$;

create or replace function public.log_submission_event()
returns trigger language plpgsql security definer set search_path = public as $$
declare org_name text; msg text; k text;
begin
  select name into org_name from public.organizations where id = new.org_id;

  if tg_op = 'INSERT' then
    k := 'submission.created';
    msg := new.title || ' submitted to ' || org_name || '.';
  elsif new.status is distinct from old.status then
    k := 'submission.' || new.status;
    msg := case new.status
      when 'reviewing'      then org_name || ' is reviewing ' || new.title || '.'
      when 'docs_requested' then org_name || ' needs more documents for ' || new.title || '.'
      when 'approved'       then org_name || ' approved ' || new.title || '.'
      when 'rejected'       then org_name || ' could not approve ' || new.title || '.'
      else org_name || ' updated ' || new.title || '.'
    end;
    new.decided_at := case when new.status in ('approved','rejected') then now() else new.decided_at end;
    new.updated_at := now();
  else
    return new;
  end if;

  insert into public.events (journey_id, submission_id, actor_id, actor_label, kind, message)
  values (new.journey_id, new.id, auth.uid(), coalesce(org_name, 'LegacyHub'), k, msg);
  return new;
end;
$$;

-- An approval completes every stage up to the approved one and promotes the
-- next. Recomputing the whole run matters: an earlier version only touched two
-- rows and could leave two stages marked current at once.
create or replace function public.advance_stage_on_approval()
returns trigger language plpgsql security definer set search_path = public as $$
declare approved_pos smallint; next_pos smallint;
begin
  if new.status = 'approved' and old.status is distinct from 'approved' and new.stage_id is not null then
    select position into approved_pos from public.journey_stages where id = new.stage_id;
    if approved_pos is null then return new; end if;

    update public.journey_stages
       set status = 'complete'::stage_status, completed_at = coalesce(completed_at, now())
     where journey_id = new.journey_id and position <= approved_pos;

    select min(position) into next_pos
      from public.journey_stages
     where journey_id = new.journey_id and position > approved_pos;

    if next_pos is not null then
      update public.journey_stages
         set status = (case when position = next_pos then 'current' else 'upcoming' end)::stage_status,
             completed_at = null
       where journey_id = new.journey_id and position > approved_pos;
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.assign_submission_reference() from public, anon, authenticated;
revoke all on function public.log_submission_event()        from public, anon, authenticated;
revoke all on function public.advance_stage_on_approval()   from public, anon, authenticated;

drop trigger if exists on_submission_reference on public.submissions;
create trigger on_submission_reference
  before insert on public.submissions
  for each row execute function public.assign_submission_reference();

drop trigger if exists on_submission_event on public.submissions;
create trigger on_submission_event
  before insert or update on public.submissions
  for each row execute function public.log_submission_event();

drop trigger if exists on_submission_approved on public.submissions;
create trigger on_submission_approved
  after update on public.submissions
  for each row execute function public.advance_stage_on_approval();

/* ---------------- Row level security ---------------- */

alter table public.organizations        enable row level security;
alter table public.org_members          enable row level security;
alter table public.submissions          enable row level security;
alter table public.submission_documents enable row level security;
alter table public.events               enable row level security;

-- The directory carries no case data, so any signed-in user may read it.
drop policy if exists "organizations readable" on public.organizations;
create policy "organizations readable" on public.organizations
  for select to authenticated using (true);

drop policy if exists "own org membership readable" on public.org_members;
create policy "own org membership readable" on public.org_members
  for select to authenticated using (user_id = (select auth.uid()));

-- Ownership is checked directly against the row's own column FIRST. The helper
-- is STABLE, so during INSERT ... RETURNING it evaluates against a snapshot
-- predating the new row and would deny reading it back — which broke journey
-- creation in the UI until this pattern was adopted.
drop policy if exists "submissions readable" on public.submissions;
create policy "submissions readable" on public.submissions for select to authenticated
  using (
    exists (select 1 from public.journeys j where j.id = journey_id and j.owner_id = (select auth.uid()))
    or public.can_access_journey(journey_id)
    or public.is_org_member(org_id)
  );

drop policy if exists "submissions insertable by family" on public.submissions;
create policy "submissions insertable by family" on public.submissions
  for insert to authenticated with check (public.can_access_journey(journey_id));

-- Only the institution holding a case may decide it. A family must never be
-- able to approve or reject their own submission.
drop policy if exists "submissions decidable by officer" on public.submissions;
create policy "submissions decidable by officer" on public.submissions
  for update to authenticated using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));

drop policy if exists "submission documents readable" on public.submission_documents;
create policy "submission documents readable" on public.submission_documents for select to authenticated
  using (exists (
    select 1 from public.submissions s
     where s.id = submission_id
       and (public.can_access_journey(s.journey_id) or public.is_org_member(s.org_id))
  ));

drop policy if exists "submission documents writable" on public.submission_documents;
create policy "submission documents writable" on public.submission_documents for insert to authenticated
  with check (exists (
    select 1 from public.submissions s where s.id = submission_id and public.can_access_journey(s.journey_id)
  ));

-- Events are scoped by SUBMISSION, not by journey. Scoping by journey let any
-- organisation with a case on a journey read every event on it — a Home Affairs
-- officer could see "submitted to Sanlam Life" and learn the family's insurer.
drop policy if exists "events readable" on public.events;
create policy "events readable" on public.events for select to authenticated
  using (
    public.can_access_journey(journey_id)
    or exists (select 1 from public.submissions s where s.id = events.submission_id and public.is_org_member(s.org_id))
  );

drop policy if exists "events insertable" on public.events;
create policy "events insertable" on public.events for insert to authenticated
  with check (
    public.can_access_journey(journey_id)
    or exists (select 1 from public.submissions s where s.id = submission_id and public.is_org_member(s.org_id))
  );

/* ---------------- Same STABLE-snapshot fix on the family tables ---------------- */

drop policy if exists "journeys readable" on public.journeys;
create policy "journeys readable" on public.journeys for select to authenticated
  using (owner_id = (select auth.uid()) or public.can_access_journey(id));

drop policy if exists "stages readable" on public.journey_stages;
create policy "stages readable" on public.journey_stages for select to authenticated
  using (
    exists (select 1 from public.journeys j where j.id = journey_id and j.owner_id = (select auth.uid()))
    or public.can_access_journey(journey_id)
  );

/* ---------------- Realtime ---------------- */
-- Enabling publication is not enough on its own; the client must also subscribe.

do $$ begin
  alter publication supabase_realtime add table public.submissions;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.events;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.journey_stages;
exception when duplicate_object then null; end $$;

/* ---------------- Seed the institution directory ---------------- */

insert into public.organizations (kind, name, province, reference_prefix) values
  ('home_affairs',     'Home Affairs — Polokwane',    'Limpopo',      'DHA'),
  ('home_affairs',     'Home Affairs — Johannesburg', 'Gauteng',      'DHA'),
  ('masters_office',   'Master of the High Court — Polokwane', 'Limpopo', 'MHC'),
  ('retirement_fund',  'Government Employees Pension Fund', null,     'GEPF'),
  ('insurer',          'Sanlam Life',                 null,           'SLM'),
  ('bank',             'FNB Estates',                 null,           'FNB'),
  ('conveyancer',      'Mokoena & Partners Conveyancers', 'Gauteng',  'CNV'),
  ('funeral_provider', 'Avbob Polokwane',             'Limpopo',      'AVB')
on conflict do nothing;
