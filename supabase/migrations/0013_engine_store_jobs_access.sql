-- The engine connects with DATABASE_URL as the low-privilege role
-- engine_store (see 0006). Give it the same kind of access to the jobs
-- tables that it has to engine_analyses / engine_certificates: only these
-- tables, through RLS policies for engine_store alone. The browser roles
-- (anon, authenticated) still have no access at all.

grant select, insert, update on engine_jobs, engine_applications, engine_notifications, engine_messages to engine_store;

drop policy if exists engine_store_jobs on engine_jobs;
create policy engine_store_jobs on engine_jobs for all to engine_store using (true) with check (true);

drop policy if exists engine_store_applications on engine_applications;
create policy engine_store_applications on engine_applications for all to engine_store using (true) with check (true);

drop policy if exists engine_store_notifications on engine_notifications;
create policy engine_store_notifications on engine_notifications for all to engine_store using (true) with check (true);

drop policy if exists engine_store_messages on engine_messages;
create policy engine_store_messages on engine_messages for all to engine_store using (true) with check (true);
