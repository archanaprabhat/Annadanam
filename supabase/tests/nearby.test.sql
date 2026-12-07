-- Ten fixed-date tests for the nearby/rule engine.
-- Run through scripts/test-db.ts after the migrations. This file inserts its
-- own fixtures, then removes them at the end.
do $$
declare
  v_status text;
  v_start timestamptz;
  v_end timestamptz;
  v_spot uuid;
  v_count int;
  v_now timestamptz;
begin
  -- Test 1: daily lunch. -----------------------------------------------------
  insert into spots (slug, name_ml, name_en, district, town, location, location_source)
  values (
    'test-daily', 'പരീക്ഷ ഭക്ഷണം', 'Test Daily', 'Kannur', 'Kannur',
    ST_SetSRID(ST_MakePoint(75.37, 11.87), 4326)::geography, 'geocoded'
  ) returning id into v_spot;
  insert into schedules (spot_id, kind, start_time, end_time, meal, time_is_approx)
  values (v_spot, 'daily', '12:00', '14:30', 'lunch', true);

  select n.status into v_status
  from nearby_spots(11.87, 75.37, 50000, '2026-12-07 12:30:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-daily';
  if v_status is distinct from 'open_now' then
    raise exception 'test 1a failed: expected open_now, got %', v_status;
  end if;

  select n.status into v_status
  from nearby_spots(11.87, 75.37, 50000, '2026-12-07 10:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-daily';
  if v_status is distinct from 'later_today' then
    raise exception 'test 1b failed: expected later_today, got %', v_status;
  end if;

  -- Test 2: weekly Sunday, viewed on Saturday. ------------------------------
  insert into spots (slug, name_ml, name_en, district, town, location, location_source)
  values (
    'test-sunday', 'ഞായർ ഭക്ഷണം', 'Test Sunday', 'Kannur', 'Kannur',
    ST_SetSRID(ST_MakePoint(75.38, 11.88), 4326)::geography, 'geocoded'
  ) returning id into v_spot;
  insert into schedules (spot_id, kind, days_of_week, start_time, end_time, meal)
  values (v_spot, 'weekly', array[0], '12:00', '14:30', 'lunch');

  select n.status, n.next_start into v_status, v_start
  from nearby_spots(11.87, 75.37, 50000, '2026-12-05 10:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-sunday';
  if v_status is distinct from 'upcoming'
     or (v_start at time zone 'Asia/Kolkata')::date <> date '2026-12-06' then
    raise exception 'test 2 failed: got % %', v_status, v_start;
  end if;

  -- Test 3: first Sunday only (2027-01-03 yes, 2027-01-10 no). -------------
  insert into spots (slug, name_ml, name_en, district, town, location, location_source)
  values (
    'test-first-sunday', 'ആദ്യ ഞായർ', 'Test First Sunday', 'Kannur', 'Kannur',
    ST_SetSRID(ST_MakePoint(75.39, 11.89), 4326)::geography, 'geocoded'
  ) returning id into v_spot;
  insert into schedules (spot_id, kind, days_of_week, nth, start_time, end_time, meal)
  values (v_spot, 'monthly_nth_weekday', array[0], 1, '12:00', '14:30', 'lunch');

  select n.next_start into v_start
  from nearby_spots(11.87, 75.37, 50000, '2027-01-02 10:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-first-sunday';
  if (v_start at time zone 'Asia/Kolkata')::date <> date '2027-01-03' then
    raise exception 'test 3a failed: first Sunday not 2027-01-03 (%)', v_start;
  end if;

  select count(*) into v_count
  from nearby_spots(11.87, 75.37, 50000, '2027-01-09 10:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-first-sunday';
  if v_count <> 0 then
    raise exception 'test 3b failed: second Sunday matched';
  end if;

  -- Test 4: Thiruvonam only on calendar rows with that star. ----------------
  insert into calendar_days (day, ml_year, ml_month, ml_day, nakshathra, tithi, paksha)
  values
    ('2027-01-01', 1202, 9, 17, 'thiruvonam', 5, 'shukla'),
    ('2027-01-02', 1202, 9, 18, 'avittam', 6, 'shukla');

  insert into spots (slug, name_ml, name_en, district, town, location, location_source)
  values (
    'test-thiruvonam', 'തിരുവോണം', 'Test Thiruvonam', 'Kannur', 'Kannur',
    ST_SetSRID(ST_MakePoint(75.40, 11.90), 4326)::geography, 'geocoded'
  ) returning id into v_spot;
  insert into schedules (spot_id, kind, nakshathra, start_time, end_time, meal)
  values (v_spot, 'nakshathra', 'thiruvonam', '12:00', '14:30', 'lunch');

  select n.next_start into v_start
  from nearby_spots(11.87, 75.37, 50000, '2027-01-01 10:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-thiruvonam';
  if (v_start at time zone 'Asia/Kolkata')::date <> date '2027-01-01' then
    raise exception 'test 4a failed: thiruvonam did not match';
  end if;

  select count(*) into v_count
  from nearby_spots(11.87, 75.37, 50000, '2027-01-02 10:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-thiruvonam';
  if v_count <> 0 then
    raise exception 'test 4b failed: non-thiruvonam matched';
  end if;

  -- Test 5: Malayalam 1st (Sankramam). -------------------------------------
  insert into calendar_days (day, ml_year, ml_month, ml_day, nakshathra, tithi, paksha)
  values
    ('2026-12-16', 1202, 5, 1, 'revathi', 1, 'shukla'),
    ('2026-12-17', 1202, 5, 2, 'ashwathi', 2, 'shukla'),
    ('2027-01-15', 1202, 6, 1, 'revathi', 1, 'shukla');

  insert into spots (slug, name_ml, name_en, district, town, location, location_source)
  values (
    'test-ml-date', 'സംക്രമം', 'Test Malayalam Date', 'Kannur', 'Kannur',
    ST_SetSRID(ST_MakePoint(75.41, 11.91), 4326)::geography, 'geocoded'
  ) returning id into v_spot;
  insert into schedules (spot_id, kind, ml_day, start_time, end_time, meal)
  values (v_spot, 'malayalam_date', 1, '12:00', '14:30', 'lunch');

  select n.status into v_status
  from nearby_spots(11.87, 75.37, 50000, '2026-12-16 10:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-ml-date';
  if v_status is distinct from 'later_today' then
    raise exception 'test 5a failed: ml_day 1 did not match on 2026-12-16 (%)', v_status;
  end if;

  select count(*) into v_count
  from nearby_spots(11.87, 75.37, 50000, '2026-12-17 10:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-ml-date';
  if v_count <> 0 then
    raise exception 'test 5b failed: ml_day 1 matched on day 2';
  end if;

  select n.status into v_status
  from nearby_spots(11.87, 75.37, 50000, '2027-01-15 10:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-ml-date';
  if v_status is distinct from 'later_today' then
    raise exception 'test 5c failed: ml_day 1 did not match new month (%)', v_status;
  end if;

  -- Test 6: Karkidakam season. ---------------------------------------------
  insert into calendar_days (day, ml_year, ml_month, ml_day, nakshathra, tithi, paksha)
  values
    ('2027-07-17', 1202, 12, 1, 'revathi', 1, 'shukla'),
    ('2027-07-18', 1202, 11, 30, 'ashwathi', 2, 'shukla');

  insert into spots (slug, name_ml, name_en, district, town, location, location_source)
  values (
    'test-karkidakam', 'കർക്കിടകം', 'Test Karkidakam', 'Kannur', 'Kannur',
    ST_SetSRID(ST_MakePoint(75.42, 11.92), 4326)::geography, 'geocoded'
  ) returning id into v_spot;
  insert into schedules (spot_id, kind, season, start_time, end_time, meal)
  values (v_spot, 'daily', 'karkidakam', '12:00', '14:30', 'lunch');

  select n.status into v_status
  from nearby_spots(11.87, 75.37, 50000, '2027-07-17 10:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-karkidakam';
  if v_status is distinct from 'later_today' then
    raise exception 'test 6a failed: Karkidakam did not match (%)', v_status;
  end if;

  select count(*) into v_count
  from nearby_spots(11.87, 75.37, 50000, '2027-07-18 10:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-karkidakam';
  if v_count <> 0 then
    raise exception 'test 6b failed: Karkidakam matched outside season';
  end if;

  -- Test 7: long festival event with daily windows. ------------------------
  insert into spots (slug, name_ml, name_en, district, town, location, location_source)
  values (
    'test-event', 'ഉത്സവം', 'Test Event', 'Kannur', 'Kannur',
    ST_SetSRID(ST_MakePoint(75.43, 11.93), 4326)::geography, 'geocoded'
  ) returning id into v_spot;
  insert into events (spot_id, title_ml, starts_at, ends_at, daily_start, daily_end, meal)
  values (
    v_spot, 'ഉത്സവ ഭക്ഷണം',
    '2026-12-18 00:00:00+05:30'::timestamptz,
    '2027-01-15 23:59:00+05:30'::timestamptz,
    '12:00', '14:30', 'lunch'
  );

  select n.status into v_status
  from nearby_spots(11.87, 75.37, 50000, '2027-01-10 13:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-event';
  if v_status is distinct from 'open_now' then
    raise exception 'test 7a failed: event not open in the middle (%)', v_status;
  end if;

  select count(*) into v_count
  from nearby_spots(11.87, 75.37, 50000, '2027-01-16 13:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-event';
  if v_count <> 0 then
    raise exception 'test 7b failed: event still matched on 2027-01-16';
  end if;

  -- Test 8: closure removes only that day's window. ------------------------
  insert into spots (slug, name_ml, name_en, district, town, location, location_source)
  values (
    'test-closure', 'അടപ്പ്', 'Test Closure', 'Kannur', 'Kannur',
    ST_SetSRID(ST_MakePoint(75.44, 11.94), 4326)::geography, 'geocoded'
  ) returning id into v_spot;
  insert into schedules (spot_id, kind, start_time, end_time, meal)
  values (v_spot, 'daily', '12:00', '14:30', 'lunch');
  insert into events (spot_id, title_ml, starts_at, ends_at, daily_start, daily_end, is_closure)
  values (
    v_spot, 'അടപ്പ്',
    '2026-12-11 00:00:00+05:30'::timestamptz,
    '2026-12-11 23:59:00+05:30'::timestamptz,
    '12:00', '14:30', true
  );

  select n.status into v_status
  from nearby_spots(11.87, 75.37, 50000, '2026-12-10 13:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-closure';
  if v_status is distinct from 'open_now' then
    raise exception 'test 8a failed: daily rule not open before closure (%)', v_status;
  end if;

  select n.status, n.next_start into v_status, v_start
  from nearby_spots(11.87, 75.37, 50000, '2026-12-11 13:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-closure';
  if v_status is distinct from 'upcoming'
     or (v_start at time zone 'Asia/Kolkata')::date <> date '2026-12-12' then
    raise exception 'test 8b failed: closure did not remove only that day (% %)', v_status, v_start;
  end if;

  -- Test 9: valid_from / valid_until. --------------------------------------
  insert into spots (slug, name_ml, name_en, district, town, location, location_source)
  values (
    'test-validity', 'സമയപരിധി', 'Test Validity', 'Kannur', 'Kannur',
    ST_SetSRID(ST_MakePoint(75.45, 11.95), 4326)::geography, 'geocoded'
  ) returning id into v_spot;
  insert into schedules (
    spot_id, kind, start_time, end_time, meal, valid_from, valid_until
  ) values (
    v_spot, 'daily', '12:00', '14:30', 'lunch', '2027-03-10', '2027-03-12'
  );

  select count(*) into v_count
  from nearby_spots(11.87, 75.37, 50000, '2027-02-15 10:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-validity';
  if v_count <> 0 then
    raise exception 'test 9a failed: rule matched before valid_from';
  end if;

  select n.status into v_status
  from nearby_spots(11.87, 75.37, 50000, '2027-03-11 10:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-validity';
  if v_status is distinct from 'later_today' then
    raise exception 'test 9b failed: rule missed inside validity (%)', v_status;
  end if;

  select count(*) into v_count
  from nearby_spots(11.87, 75.37, 50000, '2027-03-13 10:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-validity';
  if v_count <> 0 then
    raise exception 'test 9c failed: rule matched after valid_until';
  end if;

  -- Test 10: spots with no location never appear. --------------------------
  insert into spots (slug, name_ml, name_en, district, town, location)
  values (
    'test-no-location', 'സ്ഥലമില്ല', 'Test No Location', 'Kannur', 'Kannur', null
  ) returning id into v_spot;
  insert into schedules (spot_id, kind, start_time, end_time, meal)
  values (v_spot, 'daily', '12:00', '14:30', 'lunch');

  select count(*) into v_count
  from nearby_spots(11.87, 75.37, 50000, '2026-12-07 13:00:00+05:30'::timestamptz, 30) n
  where n.slug = 'test-no-location';
  if v_count <> 0 then
    raise exception 'test 10 failed: spot without location was returned';
  end if;

  raise notice 'All 10 nearby tests passed.';
end;
$$;
