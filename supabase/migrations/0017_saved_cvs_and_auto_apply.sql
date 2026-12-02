-- Saved CVs and smart auto-apply.
--
-- * engine_saved_cvs: CVs people chose to save to their account when
--   checking them ("Save this CV to my account" ticked). The text only,
--   never the file. Used to apply with a CV they already checked and for
--   auto-apply. Deleted when they delete it, or 12 months after last use.
-- * engine_profiles.auto_apply: on/off, up to 3 industries, provinces,
--   remote, contact details and which saved CV to send.
-- * engine_applications.saved_cv_id / match_reasons: which saved CV was
--   sent and, for auto-apply, why this job was picked (shown to them).

create table if not exists engine_saved_cvs (
    id          text primary key,
    user_id     text not null,
    text_hash   text not null,
    cv_text     text not null check (char_length(cv_text) <= 20000),
    first_name  text,
    surname     text,
    filename    text,
    careers     jsonb,
    previews    jsonb,
    created_at  timestamptz not null default now(),
    updated_at  timestamptz not null default now()
);
create index if not exists idx_engine_saved_cvs_user on engine_saved_cvs (user_id, updated_at desc);

alter table engine_saved_cvs enable row level security;
grant select, insert, update, delete on engine_saved_cvs to engine_store;
drop policy if exists engine_store_saved_cvs on engine_saved_cvs;
create policy engine_store_saved_cvs on engine_saved_cvs for all to engine_store using (true) with check (true);

alter table engine_profiles add column if not exists auto_apply jsonb;

alter table engine_applications add column if not exists saved_cv_id text
    references engine_saved_cvs(id) on delete set null;
alter table engine_applications add column if not exists match_reasons jsonb;

-- Nightly clean-up: saved CVs go 12 months after they were last used.
create or replace function public.purge_expired_data()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from engine_applications where created_at < now() - interval '12 months';
  delete from engine_jobs where created_at < now() - interval '12 months';
  delete from engine_certificates where issued_at < now() - interval '36 months';
  delete from engine_analyses a
   where a.created_at < now() - interval '12 months'
     and not exists (select 1 from engine_certificates c where c.analysis_id = a.id);
  delete from usage_events where created_at < now() - interval '12 months';
  delete from engine_fault_reports where created_at < now() - interval '12 months';
  delete from engine_saved_cvs where updated_at < now() - interval '12 months';
end;
$$;

revoke all on function public.purge_expired_data() from public, anon, authenticated;
