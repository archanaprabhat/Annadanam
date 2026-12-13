-- Recurring-rule expansion and the two read APIs used by the app.
-- Times in this file are interpreted in Asia/Kolkata (IST).

-- Expand every rule and event into concrete meal windows for one spot.
create or replace function _meal_windows(p_spot_id uuid, p_from date, p_to date)
returns table (
  starts_at timestamptz,
  ends_at timestamptz,
  meal meal_type,
  time_is_approx boolean
)
language sql
stable
security definer
set search_path = public
as $$
  with dates as (
    select generate_series(p_from, p_to, interval '1 day')::date as d
  ),
  cal as (
    select c.* from calendar_days c join dates on c.day = dates.d
  ),
  rule_windows as (
    select
      (d.d + s.start_time) at time zone 'Asia/Kolkata' as starts_at,
      (d.d + s.end_time + case when s.end_time <= s.start_time then interval '1 day' else interval '0' end)
        at time zone 'Asia/Kolkata' as ends_at,
      s.meal,
      s.time_is_approx
    from schedules s
    join dates d on true
    left join cal c on c.day = d.d
    where s.spot_id = p_spot_id
      and (s.valid_from is null or d.d >= s.valid_from)
      and (s.valid_until is null or d.d <= s.valid_until)
      and (
        s.kind = 'daily'
        or (s.kind = 'weekly' and extract(dow from d.d)::int = any(coalesce(s.days_of_week, '{}'::int[])))
        or (s.kind = 'monthly_date' and s.day_of_month = extract(day from d.d)::int)
        or (
          s.kind = 'monthly_nth_weekday'
          and extract(dow from d.d)::int = any(coalesce(s.days_of_week, '{}'::int[]))
          and (
            (coalesce(s.nth, 0) > 0 and ((extract(day from d.d)::int - 1) / 7 + 1) = s.nth)
            or (
              s.nth = -1
              and extract(day from d.d)::int + 7 >
                extract(day from (date_trunc('month', d.d) + interval '1 month - 1 day'))::int
            )
          )
        )
        or (s.kind = 'malayalam_date' and c.ml_day = s.ml_day)
        or (s.kind = 'nakshathra' and lower(c.nakshathra) = lower(s.nakshathra))
      )
      and (
        s.season is null
        or (s.season = 'karkidakam' and c.ml_month = 12)
        or (s.season = 'mandalakalam' and c.is_mandalakalam)
        or (s.season = 'navaratri' and c.is_navaratri)
      )
  ),
  event_days as (
    select e.*, d.d
    from events e
    join dates d
      on d.d between (e.starts_at at time zone 'Asia/Kolkata')::date
                  and (e.ends_at at time zone 'Asia/Kolkata')::date
    where e.spot_id = p_spot_id
  ),
  event_windows as (
    -- Multi-day events with a daily meal window produce one window per day.
    select
      (ed.d + ed.daily_start) at time zone 'Asia/Kolkata' as starts_at,
      (ed.d + ed.daily_end + case when ed.daily_end <= ed.daily_start then interval '1 day' else interval '0' end)
        at time zone 'Asia/Kolkata' as ends_at,
      ed.meal,
      false as time_is_approx
    from event_days ed
    where not ed.is_closure and ed.daily_start is not null and ed.daily_end is not null
    union all
    -- A single event with no daily window uses its exact timestamps.
    select ed.starts_at, ed.ends_at, ed.meal, false
    from event_days ed
    where not ed.is_closure and ed.daily_start is null
      and ed.d = (ed.starts_at at time zone 'Asia/Kolkata')::date
  ),
  closure_windows as (
    select
      (ed.d + ed.daily_start) at time zone 'Asia/Kolkata' as starts_at,
      (ed.d + ed.daily_end + case when ed.daily_end <= ed.daily_start then interval '1 day' else interval '0' end)
        at time zone 'Asia/Kolkata' as ends_at
    from event_days ed
    where ed.is_closure and ed.daily_start is not null and ed.daily_end is not null
    union all
    select ed.starts_at, ed.ends_at
    from event_days ed
    where ed.is_closure and ed.daily_start is null
      and ed.d = (ed.starts_at at time zone 'Asia/Kolkata')::date
  ),
  all_windows as (
    select * from rule_windows
    union all
    select * from event_windows
  )
  select w.starts_at, w.ends_at, w.meal, w.time_is_approx
  from all_windows w
  where not exists (
    select 1 from closure_windows c
    where c.starts_at < w.ends_at and c.ends_at > w.starts_at
  )
  order by w.starts_at;
$$;

-- Pick the single best window for a spot: open now, later today, or upcoming.
create or replace function _best_window(p_spot_id uuid, p_at timestamptz)
returns table (
  status text,
  next_start timestamptz,
  next_end timestamptz,
  meal meal_type,
  time_is_approx boolean
)
language sql
stable
security definer
set search_path = public
as $$
  with candidates as (
    select
      w.*,
      case
        when w.starts_at <= p_at and w.ends_at > p_at then 0
        when (w.starts_at at time zone 'Asia/Kolkata')::date = (p_at at time zone 'Asia/Kolkata')::date then 1
        else 2
      end as rank
    from _meal_windows(
      p_spot_id,
      (p_at at time zone 'Asia/Kolkata')::date,
      (p_at at time zone 'Asia/Kolkata')::date + 7
    ) w
    where w.ends_at > p_at
      and w.starts_at <= p_at + interval '7 days'
  )
  select
    case rank when 0 then 'open_now' when 1 then 'later_today' else 'upcoming' end,
    starts_at,
    ends_at,
    meal,
    time_is_approx
  from candidates
  order by rank, starts_at
  limit 1;
$$;

create or replace function nearby_spots(
  lat double precision,
  lng double precision,
  radius_m int default 25000,
  at_time timestamptz default now(),
  max_results int default 30
)
returns table (
  id uuid,
  slug text,
  name_ml text,
  name_en text,
  district text,
  town text,
  lat double precision,
  lng double precision,
  distance_m double precision,
  verification verification,
  status text,
  next_start timestamptz,
  next_end timestamptz,
  meal meal_type,
  time_is_approx boolean,
  location_source text,
  maps_url text
)
language sql
stable
security definer
set search_path = public
as $$
  with point as (
    select ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography as g
  ),
  candidates as (
    select
      s.id, s.slug, s.name_ml, s.name_en, s.district, s.town,
      ST_Y(s.location::geometry) as lat,
      ST_X(s.location::geometry) as lng,
      ST_Distance(s.location, point.g) as distance_m,
      s.verification,
      s.location_source,
      s.maps_url
    from spots s
    cross join point
    where s.is_active
      and s.location is not null
      and ST_DWithin(s.location, point.g, radius_m)
  ),
  best as (
    select
      c.*,
      w.status,
      w.next_start,
      w.next_end,
      w.meal,
      w.time_is_approx,
      case
        when w.status = 'open_now' then 0
        when w.status = 'later_today' then 1
        else 2
      end as status_rank
    from candidates c
    cross join lateral _best_window(c.id, at_time) w
  )
  select
    id, slug, name_ml, name_en, district, town, lat, lng, distance_m,
    verification, status, next_start, next_end, meal, time_is_approx, location_source, maps_url
  from best
  order by status_rank, distance_m, name_ml
  limit greatest(1, least(coalesce(max_results, 30), 100));
$$;

-- Used by district pages, which must also show spots that have no map pin.
create or replace function spot_statuses(p_spot_ids uuid[], at_time timestamptz default now())
returns table (
  spot_id uuid,
  status text,
  next_start timestamptz,
  next_end timestamptz,
  meal meal_type,
  time_is_approx boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select s.id, w.status, w.next_start, w.next_end, w.meal, w.time_is_approx
  from spots s
  cross join lateral _best_window(s.id, at_time) w
  where s.is_active
    and s.id = any(coalesce(p_spot_ids, '{}'::uuid[]));
$$;

grant execute on function nearby_spots(double precision, double precision, int, timestamptz, int) to anon, authenticated;
grant execute on function spot_statuses(uuid[], timestamptz) to anon, authenticated;

-- The Malayalam-calendar page needs the number of places serving on each day,
-- plus the places themselves when a day is opened. A left join keeps days with
-- no confirmed place in the grid, so the calendar stays complete.
create or replace function serving_calendar(p_from date, p_to date)
returns table (
  day date,
  ml_month int,
  ml_day int,
  nakshathra text,
  spot_id uuid,
  slug text,
  name_ml text,
  name_en text,
  district text,
  town text,
  lat double precision,
  lng double precision,
  verification verification,
  location_source text,
  maps_url text
)
language sql
stable
security definer
set search_path = public
as $$
  with dates as (
    select generate_series(p_from, p_to, interval '1 day')::date as d
  )
  select
    d.d,
    c.ml_month,
    c.ml_day,
    c.nakshathra,
    s.id,
    s.slug,
    s.name_ml,
    s.name_en,
    s.district,
    s.town,
    ST_Y(s.location::geometry),
    ST_X(s.location::geometry),
    s.verification,
    s.location_source,
    s.maps_url
  from dates d
  join calendar_days c on c.day = d.d
  left join spots s
    on s.is_active
   and exists (select 1 from _meal_windows(s.id, d.d, d.d))
  order by d.d, s.name_ml;
$$;

grant execute on function serving_calendar(date, date) to anon, authenticated;
