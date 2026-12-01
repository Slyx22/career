-- Messages between an employer and an applicant, one conversation per
-- application. The employer starts it; the applicant replies. Deleted
-- with the application (12-month clean-up). Locked like the other tables.

create table if not exists engine_messages (
    id                text primary key,
    application_id    text not null references engine_applications(id) on delete cascade,
    employer_user_id  text not null,
    applicant_user_id text not null,
    sender_role       text not null check (sender_role in ('employer','applicant')),
    body              text not null check (char_length(body) between 1 and 2000),
    company           text not null,
    job_title         text not null,
    applicant_name    text not null,
    read_at           timestamptz,
    created_at        timestamptz not null default now()
);

create index if not exists idx_engine_messages_app on engine_messages (application_id, created_at);
create index if not exists idx_engine_messages_employer on engine_messages (employer_user_id, created_at desc);
create index if not exists idx_engine_messages_applicant on engine_messages (applicant_user_id, created_at desc);

alter table engine_messages enable row level security;
