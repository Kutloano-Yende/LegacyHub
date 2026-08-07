create extension if not exists pgcrypto with schema extensions;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text check (full_name is null or char_length(full_name) between 2 and 120),
  created_at timestamptz not null default now()
);

create table public.journeys (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  deceased_name text not null check (char_length(deceased_name) between 2 and 120),
  deceased_id_number text not null check (deceased_id_number ~ '^[0-9]{13}$'),
  date_of_birth date,
  province text not null check (province in ('Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape', 'Western Cape')),
  date_of_death date not null check (date_of_death <= current_date),
  relationship text not null,
  status text not null default 'active' check (status in ('active', 'archived', 'completed')),
  created_at timestamptz not null default now(),
  constraint death_after_birth check (date_of_birth is null or date_of_death >= date_of_birth)
);

create index journeys_owner_created_idx on public.journeys (owner_id, created_at desc);

create table public.journey_stages (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys(id) on delete cascade,
  position integer not null check (position between 1 and 20),
  title text not null check (char_length(title) between 2 and 120),
  owner text not null,
  description text,
  duration text,
  next_step text,
  documents text[] not null default '{}',
  status text not null default 'upcoming' check (status in ('complete', 'current', 'upcoming')),
  completed_at timestamptz,
  unique (journey_id, position)
);

create index journey_stages_journey_position_idx on public.journey_stages (journey_id, position);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys(id) on delete cascade,
  stage_id uuid references public.journey_stages(id) on delete set null,
  label text not null check (char_length(label) between 3 and 180),
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create index tasks_journey_created_idx on public.tasks (journey_id, created_at);

create table public.family_members (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  email text not null check (email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  full_name text check (full_name is null or char_length(full_name) between 2 and 120),
  role text not null check (role in ('Executor', 'Beneficiary', 'Attorney', 'Family member')),
  created_at timestamptz not null default now(),
  unique (journey_id, email)
);

create index family_members_journey_created_idx on public.family_members (journey_id, created_at);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys(id) on delete cascade,
  stage_id uuid references public.journey_stages(id) on delete set null,
  name text not null check (char_length(name) between 1 and 180),
  storage_path text not null,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index documents_journey_created_idx on public.documents (journey_id, created_at desc);

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger create_profile_after_signup
after insert on auth.users
for each row execute function public.create_profile_for_new_user();

create or replace function public.create_default_journey_stages()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.journey_stages (journey_id, position, title, owner, description, duration, next_step, documents, status)
  values
    (new.id, 1, 'Death registered', 'Department of Home Affairs', 'A doctor or funeral parlour completes the DHA-1663 notification of death and Home Affairs registers it.', 'Same day to 3 days', 'Request the official death certificate and several certified copies.', array['DHA-1663 notification of death', 'ID of the deceased', 'ID of the informant'], 'current'),
    (new.id, 2, 'Death certificate issued', 'Department of Home Affairs', 'Home Affairs issues the death certificate required by banks, insurers, funds and the Master''s Office.', 'Same day to 8 weeks', 'Order enough certified copies for every institution handling the estate.', array['Abridged death certificate', 'Unabridged death certificate'], 'upcoming'),
    (new.id, 3, 'Funeral arrangements', 'Funeral parlour and policy providers', 'Coordinate burial or cremation and submit any funeral policy claim.', '2 to 7 days', 'Keep the invoice because reasonable funeral costs may be claimed from the estate.', array['Funeral policy schedule', 'Death certificate', 'Claimant ID'], 'upcoming'),
    (new.id, 4, 'Estate reported to the Master', 'Master of the High Court', 'Lodge the J294 death notice and supporting documents so an executor or Master''s representative can be appointed.', 'About 21 working days', 'Wait for Letters of Executorship or Letters of Authority.', array['J294 death notice', 'Original will if available', 'Inventory of assets (J243)', 'Acceptance of trust (J190)'], 'upcoming'),
    (new.id, 5, 'Retirement and group benefits', 'Employer and pension administrator', 'Notify the employer and fund. Trustees distribute retirement benefits under Section 37C of the Pension Funds Act.', '4 to 6 months', 'Contact the fund now because this process can run alongside the Master''s Office process.', array['Fund membership number', 'Death certificate', 'Dependant declaration', 'IDs of dependants'], 'upcoming'),
    (new.id, 6, 'Insurance and policy claims', 'Insurers and UIF', 'Identify life cover, funeral policies, credit life cover and any UIF death benefit.', '2 to 8 weeks', 'Ask every lender whether credit life cover applies to the outstanding debt.', array['Policy schedules', 'Death certificate', 'Beneficiary IDs', 'Bank confirmation letter'], 'upcoming'),
    (new.id, 7, 'Estate administration', 'Master of the High Court', 'Advertise for creditors, settle approved debts and prepare the liquidation and distribution account.', '6 to 12 months', 'Track the statutory creditor period before lodging the distribution account.', array['Liquidation and distribution account', 'Creditor advertisements', 'Estate bank statements'], 'upcoming'),
    (new.id, 8, 'Property transfer', 'Conveyancer and Deeds Office', 'Transfer fixed property after the liquidation and distribution account is approved.', '3 to 4 months', 'Appoint a conveyancer and begin rates clearance preparation.', array['Title deed', 'Rates clearance certificate', 'Approved L&D account', 'Transfer duty exemption'], 'upcoming'),
    (new.id, 9, 'Completion', 'Master of the High Court', 'Distribute the remaining assets and close the estate file.', 'Varies', 'Keep the completed journey as the family''s estate record.', array['Master''s filing notice', 'Final distribution confirmations'], 'upcoming');
  return new;
end;
$$;

create trigger create_stages_after_journey
after insert on public.journeys
for each row execute function public.create_default_journey_stages();

alter table public.profiles enable row level security;
alter table public.journeys enable row level security;
alter table public.journey_stages enable row level security;
alter table public.tasks enable row level security;
alter table public.family_members enable row level security;
alter table public.documents enable row level security;

create policy "profiles_read_own" on public.profiles for select to authenticated using (id = auth.uid());
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "journeys_read_own" on public.journeys for select to authenticated using (owner_id = auth.uid());
create policy "journeys_insert_own" on public.journeys for insert to authenticated with check (owner_id = auth.uid());
create policy "journeys_update_own" on public.journeys for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "journeys_delete_own" on public.journeys for delete to authenticated using (owner_id = auth.uid());

create policy "stages_read_for_owner" on public.journey_stages for select to authenticated using (exists (select 1 from public.journeys where journeys.id = journey_stages.journey_id and journeys.owner_id = auth.uid()));
create policy "stages_insert_for_owner" on public.journey_stages for insert to authenticated with check (exists (select 1 from public.journeys where journeys.id = journey_stages.journey_id and journeys.owner_id = auth.uid()));
create policy "stages_update_for_owner" on public.journey_stages for update to authenticated using (exists (select 1 from public.journeys where journeys.id = journey_stages.journey_id and journeys.owner_id = auth.uid())) with check (exists (select 1 from public.journeys where journeys.id = journey_stages.journey_id and journeys.owner_id = auth.uid()));
create policy "stages_delete_for_owner" on public.journey_stages for delete to authenticated using (exists (select 1 from public.journeys where journeys.id = journey_stages.journey_id and journeys.owner_id = auth.uid()));

create policy "tasks_read_for_owner" on public.tasks for select to authenticated using (exists (select 1 from public.journeys where journeys.id = tasks.journey_id and journeys.owner_id = auth.uid()));
create policy "tasks_insert_for_owner" on public.tasks for insert to authenticated with check (exists (select 1 from public.journeys where journeys.id = tasks.journey_id and journeys.owner_id = auth.uid()));
create policy "tasks_update_for_owner" on public.tasks for update to authenticated using (exists (select 1 from public.journeys where journeys.id = tasks.journey_id and journeys.owner_id = auth.uid())) with check (exists (select 1 from public.journeys where journeys.id = tasks.journey_id and journeys.owner_id = auth.uid()));
create policy "tasks_delete_for_owner" on public.tasks for delete to authenticated using (exists (select 1 from public.journeys where journeys.id = tasks.journey_id and journeys.owner_id = auth.uid()));

create policy "family_read_for_owner_or_member" on public.family_members for select to authenticated using (user_id = auth.uid() or exists (select 1 from public.journeys where journeys.id = family_members.journey_id and journeys.owner_id = auth.uid()));
create policy "family_insert_for_owner" on public.family_members for insert to authenticated with check (exists (select 1 from public.journeys where journeys.id = family_members.journey_id and journeys.owner_id = auth.uid()));
create policy "family_update_for_owner" on public.family_members for update to authenticated using (exists (select 1 from public.journeys where journeys.id = family_members.journey_id and journeys.owner_id = auth.uid())) with check (exists (select 1 from public.journeys where journeys.id = family_members.journey_id and journeys.owner_id = auth.uid()));
create policy "family_delete_for_owner" on public.family_members for delete to authenticated using (exists (select 1 from public.journeys where journeys.id = family_members.journey_id and journeys.owner_id = auth.uid()));

create policy "documents_read_for_owner" on public.documents for select to authenticated using (exists (select 1 from public.journeys where journeys.id = documents.journey_id and journeys.owner_id = auth.uid()));
create policy "documents_insert_for_owner" on public.documents for insert to authenticated with check (exists (select 1 from public.journeys where journeys.id = documents.journey_id and journeys.owner_id = auth.uid()));
create policy "documents_update_for_owner" on public.documents for update to authenticated using (exists (select 1 from public.journeys where journeys.id = documents.journey_id and journeys.owner_id = auth.uid())) with check (exists (select 1 from public.journeys where journeys.id = documents.journey_id and journeys.owner_id = auth.uid()));
create policy "documents_delete_for_owner" on public.documents for delete to authenticated using (exists (select 1 from public.journeys where journeys.id = documents.journey_id and journeys.owner_id = auth.uid()));

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.profiles, public.journeys, public.journey_stages, public.tasks, public.family_members, public.documents to authenticated;

revoke all on function public.create_profile_for_new_user() from public;
revoke all on function public.create_default_journey_stages() from public;
