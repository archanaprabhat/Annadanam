-- Admin-only writes and reads that PostgREST cannot express directly because
-- the pin is a PostGIS geography column. Each function repeats the is_admin()
-- check, so a leaked anon key still cannot use them.

create or replace function set_spot_location(p_spot_id uuid, p_lat double precision, p_lng double precision)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if p_lat is null or p_lng is null or p_lat < -90 or p_lat > 90 or p_lng < -180 or p_lng > 180 then
    raise exception 'invalid coordinates' using errcode = '22023';
  end if;
  update spots
  set location = ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
      location_source = 'owner_pinned'
  where id = p_spot_id;
  if not found then
    raise exception 'spot not found' using errcode = 'P0002';
  end if;
end;
$$;

-- One row per spot, with lat/lng, for the admin list. Filters are optional.
create or replace function admin_spot_rows(
  p_search text default null,
  p_district text default null,
  p_verification text default null,
  p_pin text default null
)
returns table (
  id uuid,
  slug text,
  name_ml text,
  name_en text,
  type spot_type,
  district text,
  town text,
  lat double precision,
  lng double precision,
  verification verification,
  is_active boolean,
  location_source text,
  photo_path text,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  return query
  select
    s.id, s.slug, s.name_ml, s.name_en, s.type, s.district, s.town,
    ST_Y(s.location::geometry), ST_X(s.location::geometry),
    s.verification, s.is_active, s.location_source, s.photo_path, s.updated_at
  from spots s
  where (p_search is null or p_search = ''
         or s.name_ml ilike '%' || p_search || '%'
         or coalesce(s.name_en, '') ilike '%' || p_search || '%'
         or coalesce(s.town, '') ilike '%' || p_search || '%')
    and (p_district is null or p_district = '' or s.district = p_district)
    and (p_verification is null or p_verification = '' or s.verification::text = p_verification)
    and (p_pin is null or p_pin = '' or (p_pin = 'has' and s.location is not null)
         or (p_pin = 'none' and s.location is null))
  order by s.updated_at desc
  limit 200;
end;
$$;

grant execute on function set_spot_location(uuid, double precision, double precision) to authenticated;
grant execute on function admin_spot_rows(text, text, text, text) to authenticated;
