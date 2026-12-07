-- Row level security. The dashboard is protected three times: the route guard,
-- these policies, and the admin-only SQL functions.

create or replace function is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins where user_id = auth.uid()
  );
$$;

alter table spots enable row level security;
alter table schedules enable row level security;
alter table events enable row level security;
alter table calendar_days enable row level security;
alter table submissions enable row level security;
alter table admins enable row level security;

-- Public reads of active spots. Admins can read inactive/hidden rows too.
create policy "spots_public_read" on spots
  for select using (is_active or is_admin());
create policy "spots_admin_insert" on spots
  for insert with check (is_admin());
create policy "spots_admin_update" on spots
  for update using (is_admin()) with check (is_admin());
create policy "spots_admin_delete" on spots
  for delete using (is_admin());

create policy "schedules_public_read" on schedules
  for select using (
    exists (select 1 from spots s where s.id = schedules.spot_id and (s.is_active or is_admin()))
  );
create policy "schedules_admin_insert" on schedules
  for insert with check (is_admin());
create policy "schedules_admin_update" on schedules
  for update using (is_admin()) with check (is_admin());
create policy "schedules_admin_delete" on schedules
  for delete using (is_admin());

create policy "events_public_read" on events
  for select using (
    exists (select 1 from spots s where s.id = events.spot_id and (s.is_active or is_admin()))
  );
create policy "events_admin_insert" on events
  for insert with check (is_admin());
create policy "events_admin_update" on events
  for update using (is_admin()) with check (is_admin());
create policy "events_admin_delete" on events
  for delete using (is_admin());

create policy "calendar_public_read" on calendar_days
  for select using (true);
create policy "calendar_admin_insert" on calendar_days
  for insert with check (is_admin());
create policy "calendar_admin_update" on calendar_days
  for update using (is_admin()) with check (is_admin());
create policy "calendar_admin_delete" on calendar_days
  for delete using (is_admin());

create policy "submissions_insert_own" on submissions
  for insert with check (submitted_by = auth.uid());
create policy "submissions_read_own" on submissions
  for select using (submitted_by = auth.uid() or is_admin());
create policy "submissions_admin_update" on submissions
  for update using (is_admin()) with check (is_admin());
create policy "submissions_admin_delete" on submissions
  for delete using (is_admin());

-- admins deliberately has no policy. is_admin() is security definer and reads
-- the table directly; anon/authenticated cannot select it.

grant usage on schema public to anon, authenticated;
grant select on spots, schedules, events, calendar_days to anon, authenticated;
grant insert, update, delete on spots, schedules, events, calendar_days to authenticated;
grant select, insert on submissions to authenticated;
grant update, delete on submissions to authenticated;
grant execute on function is_admin() to anon, authenticated;
