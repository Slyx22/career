-- Notification box for job seekers: updates when an employer reviews,
-- shortlists, turns down or hires them, and when auto-apply applies for
-- them. Kept with the application: deleting an application (12-month
-- clean-up) deletes its notifications too. Locked like the other tables.

alter table engine_applications add column if not exists viewed_at timestamptz;

create table if not exists engine_notifications (
    id             text primary key,
    user_id        text not null,
    application_id text not null references engine_applications(id) on delete cascade,
    kind           text not null check (kind in ('applied','auto_applied','viewed','shortlisted','not_a_fit','hired')),
    source         text not null check (source in ('manual','auto')),
    company        text not null,
    job_title      text not null,
    read_at        timestamptz,
    created_at     timestamptz not null default now()
);

create index if not exists idx_engine_notifications_user on engine_notifications (user_id, created_at desc);
create index if not exists idx_engine_applications_user on engine_applications (applicant_user_id, created_at desc);

alter table engine_notifications enable row level security;
