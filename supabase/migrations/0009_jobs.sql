-- Sirius jobs: employers post jobs, job seekers apply on Sirius, and each
-- application carries its readiness score and skill breakdown.
--
-- Run once: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Safe to run again. Matches python-engine/app/jobs/store.py.
--
-- RLS is on with NO policies, like engine_analyses: the browser can't read
-- or write these tables. Only the engine (service role key, server side)
-- can, and it checks the employer owns a job before showing applicants.

create table if not exists engine_jobs (
    id               text primary key,
    employer_user_id text not null,
    company          text not null,
    title            text not null,
    description      text not null,
    location         text not null,
    job_type         text not null check (job_type in ('learnership','internship','graduate','entry','experienced')),
    career_slug      text not null,
    family           text not null,
    skills           jsonb not null default '[]'::jsonb,
    certifications   jsonb not null default '[]'::jsonb,
    auto_apply_bar   integer not null check (auto_apply_bar between 0 and 100),
    salary           text,
    closes_on        date,
    status           text not null default 'open' check (status in ('open','filled','closed')),
    created_at       timestamptz not null default now()
);

create table if not exists engine_applications (
    id                text primary key,
    job_id            text not null references engine_jobs(id) on delete cascade,
    analysis_id       text not null references engine_analyses(id) on delete cascade,
    applicant_user_id text,
    first_name        text not null,
    surname           text not null,
    email             text not null,
    phone             text,
    score             integer not null check (score between 0 and 100),
    breakdown         jsonb not null default '[]'::jsonb,
    cv_text           text not null default '',
    source            text not null check (source in ('manual','auto')),
    status            text not null default 'new' check (status in ('new','shortlisted','not_a_fit','hired')),
    created_at        timestamptz not null default now()
);

create index if not exists idx_engine_jobs_open on engine_jobs (status, created_at desc);
create index if not exists idx_engine_jobs_employer on engine_jobs (employer_user_id, created_at desc);
create index if not exists idx_engine_jobs_family on engine_jobs (family);
create index if not exists idx_engine_applications_job on engine_applications (job_id, score desc);
create unique index if not exists uq_engine_applications_user_job
    on engine_applications (job_id, applicant_user_id) where applicant_user_id is not null;

alter table engine_jobs enable row level security;
alter table engine_applications enable row level security;

-- Retention: applications hold CV text, so they follow the analyses rule
-- and are deleted 12 months after they were made; job posts are deleted
-- 12 months after posting, with their applications (the cascade above also
-- removes them when their analysis is purged). Replaces the function from
-- 0007/0008 with the same rules plus these two.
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
  delete from feature_interest where created_at < now() - interval '24 months';
  delete from usage_events where created_at < now() - interval '12 months';
end;
$$;

revoke all on function public.purge_expired_data() from public, anon, authenticated;
