-- Shared write helpers and the admin submission approval workflow.

-- Lower-case ASCII slug. Malayalam names fall through to a short hash slug.
create or replace function slugify(value text)
returns text
language sql
immutable
as $$
  select trim(both '-' from regexp_replace(lower(coalesce(value, '')), '[^a-z0-9]+', '-', 'g'));
$$;

create or replace function unique_spot_slug(p_name text, p_town text)
returns text
language plpgsql
as $$
declare
  base text;
  candidate text;
  n int := 1;
begin
  base := slugify(coalesce(p_name, '') || ' ' || coalesce(p_town, ''));
  if base = '' then
    base := 'spot-' || substr(md5(random()::text), 1, 8);
  end if;
  candidate := base;
  while exists (select 1 from spots where slug = candidate) loop
    n := n + 1;
    candidate := base || '-' || n;
  end loop;
  return candidate;
end;
$$;

-- Insert the schedule rules carried by a submission payload.
create or replace function insert_schedules_from_json(p_spot_id uuid, p_rules jsonb)
returns int
language plpgsql
as $$
declare
  r jsonb;
  inserted int := 0;
begin
  if p_rules is null or jsonb_typeof(p_rules) <> 'array' then
    return 0;
  end if;
  for r in select * from jsonb_array_elements(p_rules) loop
    insert into schedules (
      spot_id, kind, days_of_week, nth, day_of_month, ml_day, nakshathra, tithi, paksha,
      season, start_time, end_time, time_is_approx, meal, note_ml, note_en, valid_from, valid_until
    ) values (
      p_spot_id,
      (r->>'kind')::rule_kind,
      case when jsonb_typeof(r->'days_of_week') = 'array'
        then array(select value::int from jsonb_array_elements_text(r->'days_of_week'))
        else null end,
      nullif(r->>'nth', '')::int,
      nullif(r->>'day_of_month', '')::int,
      nullif(r->>'ml_day', '')::int,
      nullif(r->>'nakshathra', ''),
      nullif(r->>'tithi', '')::int,
      nullif(r->>'paksha', ''),
      nullif(r->>'season', '')::season_kind,
      (r->>'start_time')::time,
      (r->>'end_time')::time,
      coalesce((r->>'time_is_approx')::boolean, true),
      coalesce(nullif(r->>'meal', ''), 'lunch')::meal_type,
      nullif(r->>'note_ml', ''),
      nullif(r->>'note_en', ''),
      nullif(r->>'valid_from', '')::date,
      nullif(r->>'valid_until', '')::date
    );
    inserted := inserted + 1;
  end loop;
  return inserted;
end;
$$;

create or replace function insert_events_from_json(p_spot_id uuid, p_events jsonb)
returns int
language plpgsql
as $$
declare
  e jsonb;
  inserted int := 0;
begin
  if p_events is null or jsonb_typeof(p_events) <> 'array' then
    return 0;
  end if;
  for e in select * from jsonb_array_elements(p_events) loop
    insert into events (
      spot_id, title_ml, title_en, starts_at, ends_at, daily_start, daily_end,
      meal, is_closure, note_ml, note_en
    ) values (
      p_spot_id,
      nullif(e->>'title_ml', ''),
      nullif(e->>'title_en', ''),
      (e->>'starts_at')::timestamptz,
      (e->>'ends_at')::timestamptz,
      nullif(e->>'daily_start', '')::time,
      nullif(e->>'daily_end', '')::time,
      coalesce(nullif(e->>'meal', ''), 'lunch')::meal_type,
      coalesce((e->>'is_closure')::boolean, false),
      nullif(e->>'note_ml', ''),
      nullif(e->>'note_en', '')
    );
    inserted := inserted + 1;
  end loop;
  return inserted;
end;
$$;

-- At most 10 submissions per signed-in user per IST day.
create or replace function enforce_submission_rate_limit()
returns trigger
language plpgsql
as $$
declare
  day_start timestamptz;
  used int;
begin
  day_start := date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
  select count(*) into used
  from submissions
  where submitted_by = new.submitted_by and created_at >= day_start;
  if used >= 10 then
    raise exception 'submission limit reached (10 per day)' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger submissions_rate_limit
before insert on submissions
for each row execute function enforce_submission_rate_limit();

-- Approve a pending submission in one transaction. Only admins can call this,
-- and the check is repeated here even though the route guard also checks.
create or replace function approve_submission(submission_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  sub submissions%rowtype;
  p jsonb;
  v_spot_id uuid;
  v_name text;
  v_town text;
  v_type spot_type;
  v_location geography(Point,4326);
begin
  if not is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  select * into sub from submissions where id = submission_id for update;
  if not found then
    raise exception 'submission not found' using errcode = 'P0002';
  end if;
  if sub.status <> 'pending' then
    raise exception 'submission is already reviewed' using errcode = 'P0001';
  end if;

  p := sub.payload;

  if sub.kind = 'new_spot' then
    v_name := coalesce(nullif(p->>'name_en', ''), p->>'name_ml');
    v_town := nullif(p->>'town', '');
    v_type := coalesce(nullif(p->>'type', ''), 'other')::spot_type;
    if nullif(p->'location'->>'lat', '') is not null and nullif(p->'location'->>'lng', '') is not null then
      v_location := ST_SetSRID(
        ST_MakePoint((p->'location'->>'lng')::float8, (p->'location'->>'lat')::float8),
        4326
      )::geography;
    else
      v_location := null;
    end if;

    insert into spots (
      slug, name_ml, name_en, name_en_is_auto, type, district, town, location, location_source,
      address_ml, address_en, phone, description_ml, description_en, photo_path,
      verification, verified_at, source_note
    ) values (
      unique_spot_slug(v_name, v_town),
      p->>'name_ml',
      nullif(p->>'name_en', ''),
      coalesce((p->>'name_en_is_auto')::boolean, false),
      v_type,
      p->>'district',
      v_town,
      v_location,
      coalesce(nullif(p->>'location_source', ''), 'submitted'),
      nullif(p->>'address_ml', ''),
      nullif(p->>'address_en', ''),
      nullif(p->>'phone', ''),
      nullif(p->>'description_ml', ''),
      nullif(p->>'description_en', ''),
      coalesce(nullif(p->>'photo_path', ''), sub.photo_path),
      'verified',
      now(),
      'Approved submission ' || sub.id::text
    )
    returning id into v_spot_id;

    perform insert_schedules_from_json(v_spot_id, p->'schedules');
    perform insert_events_from_json(v_spot_id, p->'events');

  elsif sub.kind = 'edit_spot' then
    v_spot_id := coalesce(sub.target_spot_id, nullif(p->>'spot_id', '')::uuid);
    if v_spot_id is null or not exists (select 1 from spots where id = v_spot_id) then
      raise exception 'spot not found for edit' using errcode = 'P0002';
    end if;
    p := coalesce(p->'changes', p);

    update spots set
      name_ml = case when p ? 'name_ml' then p->>'name_ml' else name_ml end,
      name_en = case when p ? 'name_en' then nullif(p->>'name_en', '') else name_en end,
      type = case when p ? 'type' then (p->>'type')::spot_type else type end,
      district = case when p ? 'district' then p->>'district' else district end,
      town = case when p ? 'town' then nullif(p->>'town', '') else town end,
      location = case
        when p ? 'location' and nullif(p->'location'->>'lat', '') is not null
          then ST_SetSRID(ST_MakePoint((p->'location'->>'lng')::float8, (p->'location'->>'lat')::float8), 4326)::geography
        else location end,
      location_source = case when p ? 'location' then 'submitted' else location_source end,
      address_ml = case when p ? 'address_ml' then nullif(p->>'address_ml', '') else address_ml end,
      address_en = case when p ? 'address_en' then nullif(p->>'address_en', '') else address_en end,
      phone = case when p ? 'phone' then nullif(p->>'phone', '') else phone end,
      description_ml = case when p ? 'description_ml' then nullif(p->>'description_ml', '') else description_ml end,
      description_en = case when p ? 'description_en' then nullif(p->>'description_en', '') else description_en end,
      photo_path = case when p ? 'photo_path' then nullif(p->>'photo_path', '') else photo_path end,
      verification = 'verified',
      verified_at = now()
    where id = v_spot_id;

    -- Rules are only replaced when the submitter explicitly included a new list.
    -- `p` now points at `changes`, so read schedules from the full payload.
    if sub.payload ? 'schedules' then
      delete from schedules where spot_id = v_spot_id;
      perform insert_schedules_from_json(v_spot_id, sub.payload->'schedules');
    end if;

  elsif sub.kind = 'new_event' then
    v_spot_id := coalesce(sub.target_spot_id, nullif(p->>'spot_id', '')::uuid);
    if v_spot_id is null or not exists (select 1 from spots where id = v_spot_id) then
      raise exception 'spot not found for event' using errcode = 'P0002';
    end if;
    perform insert_events_from_json(v_spot_id, jsonb_build_array(p));
    update spots set verification = 'verified', verified_at = now() where id = v_spot_id;
  else
    raise exception 'unknown submission kind';
  end if;

  update submissions set
    status = 'approved',
    reviewed_by = auth.uid(),
    reviewed_at = now()
  where id = submission_id;

  return v_spot_id;
end;
$$;

create or replace function reject_submission(submission_id uuid, note text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if note is null or btrim(note) = '' then
    raise exception 'a rejection note is required' using errcode = 'P0001';
  end if;
  update submissions
  set status = 'rejected',
      reviewer_note = note,
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = submission_id and status = 'pending';
  if not found then
    raise exception 'pending submission not found' using errcode = 'P0002';
  end if;
end;
$$;

grant execute on function approve_submission(uuid) to authenticated;
grant execute on function reject_submission(uuid, text) to authenticated;
grant execute on function slugify(text) to anon, authenticated;
