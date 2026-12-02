-- Employer organisations, job websites and "Report a fault".
--
-- * engine_jobs.website: the employer's website, shown on the job.
-- * engine_profiles.org_*: the employer's organisation (name, website,
--   location), saved from their first job and filled in on the next ones.
-- * engine_fault_reports: every "Report a fault" message. The website also
--   emails it to the team; this copy means none are lost.
-- Locked like the other engine tables: only engine_store can use them.

alter table engine_jobs add column if not exists website text;

alter table engine_profiles add column if not exists org_company text;
alter table engine_profiles add column if not exists org_website text;
alter table engine_profiles add column if not exists org_location text;

create table if not exists engine_fault_reports (
    id          text primary key,
    user_id     text,
    email       text,
    page        text,
    message     text not null check (char_length(message) between 1 and 4000),
    user_agent  text,
    emailed     boolean not null default false,
    created_at  timestamptz not null default now()
);

alter table engine_fault_reports enable row level security;

grant select, insert on engine_fault_reports to engine_store;
drop policy if exists engine_store_fault_reports on engine_fault_reports;
create policy engine_store_fault_reports on engine_fault_reports for all to engine_store using (true) with check (true);

-- Nightly clean-up: fault reports are kept for 12 months.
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
end;
$$;

revoke all on function public.purge_expired_data() from public, anon, authenticated;
