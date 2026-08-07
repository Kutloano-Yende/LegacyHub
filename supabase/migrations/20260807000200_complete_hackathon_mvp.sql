alter table public.tasks
  add column if not exists due_date date;

alter table public.documents
  add column if not exists category text not null default 'Estate',
  add column if not exists status text not null default 'uploaded',
  add column if not exists mime_type text,
  add column if not exists size_bytes bigint;

alter table public.documents
  drop constraint if exists documents_category_check,
  add constraint documents_category_check check (category in ('Identity', 'Estate', 'Benefits', 'Insurance', 'Property')),
  drop constraint if exists documents_status_check,
  add constraint documents_status_check check (status in ('uploaded', 'missing')),
  drop constraint if exists documents_size_bytes_check,
  add constraint documents_size_bytes_check check (size_bytes is null or size_bytes between 0 and 10485760);

create table if not exists public.guide_messages (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys(id) on delete cascade,
  role text not null check (role in ('guide', 'user')),
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index if not exists guide_messages_journey_created_idx
  on public.guide_messages (journey_id, created_at);

alter table public.guide_messages enable row level security;

create policy "guide_messages_read_for_owner" on public.guide_messages
  for select to authenticated
  using (exists (select 1 from public.journeys where journeys.id = guide_messages.journey_id and journeys.owner_id = auth.uid()));

create policy "guide_messages_insert_for_owner" on public.guide_messages
  for insert to authenticated
  with check (exists (select 1 from public.journeys where journeys.id = guide_messages.journey_id and journeys.owner_id = auth.uid()));

create policy "guide_messages_delete_for_owner" on public.guide_messages
  for delete to authenticated
  using (exists (select 1 from public.journeys where journeys.id = guide_messages.journey_id and journeys.owner_id = auth.uid()));

grant select, insert, delete on public.guide_messages to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('journey-documents', 'journey-documents', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "journey_documents_read_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'journey-documents' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "journey_documents_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'journey-documents' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "journey_documents_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'journey-documents' and (storage.foldername(name))[1] = auth.uid()::text);
