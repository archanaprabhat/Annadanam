-- Read helpers for the browser. PostGIS geography is awkward to expose through
-- PostgREST, so return lat/lng explicitly. Only active spots are visible here.

create or replace function public_spots(p_district text default null)
returns table (
  id uuid,
  slug text,
  name_ml text,
  name_en text,
  district text,
  town text,
  lat double precision,
  lng double precision,
  verification verification,
  photo_path text,
  maps_url text,
  location_source text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    s.id, s.slug, s.name_ml, s.name_en, s.district, s.town,
    ST_Y(s.location::geometry), ST_X(s.location::geometry),
    s.verification, s.photo_path, s.maps_url, s.location_source
  from spots s
  where s.is_active
    and (p_district is null or s.district = p_district)
  order by s.name_ml;
$$;

-- Used only by the admin pin page. The explicit is_admin() check keeps this
-- safe even though it is a security-definer function.
create or replace function admin_spot_location(p_spot_id uuid)
returns table (lat double precision, lng double precision, location_source text)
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
  select ST_Y(s.location::geometry), ST_X(s.location::geometry), s.location_source
  from spots s
  where s.id = p_spot_id;
end;
$$;

grant execute on function public_spots(text) to anon, authenticated;
grant execute on function admin_spot_location(uuid) to authenticated;
