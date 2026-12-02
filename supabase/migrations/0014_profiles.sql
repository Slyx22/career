-- One row per signed-in user: their answer to "employer, job seeker or
-- just a CV check?" (asked once) and their latest CV check, so the jobs
-- section can open once they've checked their CV. Locked like the other
-- tables; only the engine (engine_store) can read or write it.

create table if not exists engine_profiles (
    user_id          text primary key,
    role             text check (role in ('employer','seeker','cv_only')),
    last_analysis_id text references engine_analyses(id) on delete set null,
    last_score       integer check (last_score between 0 and 100),
    last_career      text,
    updated_at       timestamptz not null default now()
);

alter table engine_profiles enable row level security;

grant select, insert, update on engine_profiles to engine_store;
drop policy if exists engine_store_profiles on engine_profiles;
create policy engine_store_profiles on engine_profiles for all to engine_store using (true) with check (true);
