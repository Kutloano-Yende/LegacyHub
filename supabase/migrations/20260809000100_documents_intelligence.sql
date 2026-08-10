-- Phase 1 — documents schema drift.
--
-- The app (use-documents.ts / DocumentRow) and the AI context builder read and
-- write category, status, mime_type and size_bytes, but the documents table
-- never had them. So every REAL (non-demo) document upload/read was broken, and
-- the AI's "documents?select=name,status" query silently 400'd, dropping the
-- family's document context from the model. This adds the columns the code
-- already expects, plus the verification fields the checklist workflow needs.

alter table public.documents
  add column if not exists category   text,
  add column if not exists status     text not null default 'uploaded',
  add column if not exists mime_type   text,
  add column if not exists size_bytes  bigint,
  add column if not exists verified_by  uuid references auth.users(id) on delete set null,
  add column if not exists verified_at  timestamptz;

-- Constrain status to the states the product uses now, with room for the
-- document-checklist workflow later (required / verified / not_applicable).
do $$ begin
  alter table public.documents
    add constraint documents_status_chk
    check (status in ('uploaded', 'missing', 'required', 'verified', 'not_applicable'));
exception when duplicate_object then null; end $$;

comment on column public.documents.status is
  'uploaded | missing | required | verified | not_applicable. Real rows are uploaded; missing/required are surfaced by the app for outstanding items.';
comment on column public.documents.verified_by is
  'Set when an institution officer confirms a document. The verification loop links through submission_documents.';
