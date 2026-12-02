-- Indeed-style job details: pay as an amount or range per period, the
-- kind of contract, where the work happens, benefits, the description in
-- guided sections, and an optional link to apply on the company's own site.

alter table engine_jobs add column if not exists pay_min          integer check (pay_min > 0);
alter table engine_jobs add column if not exists pay_max          integer check (pay_max > 0);
alter table engine_jobs add column if not exists pay_period       text check (pay_period in ('hour','day','week','month','year'));
alter table engine_jobs add column if not exists employment_types jsonb;
alter table engine_jobs add column if not exists work_setting     text check (work_setting in ('onsite','hybrid','remote'));
alter table engine_jobs add column if not exists benefits         jsonb;
alter table engine_jobs add column if not exists sections         jsonb;
alter table engine_jobs add column if not exists apply_url        text;
