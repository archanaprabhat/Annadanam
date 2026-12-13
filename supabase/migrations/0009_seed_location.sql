-- The CSV importer runs with the service role key and cannot write a PostGIS
-- geography column through PostgREST. This helper is the only write path for
-- seed pins. It is granted to service_role only.
create or replace function seed_spot_location(
  p_spot_id uuid,
  p_lat double precision,
  p_lng double precision,
  p_source text default 'town_centroid'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_lat is null or p_lng is null or p_lat < -90 or p_lat > 90 or p_lng < -180 or p_lng > 180 then
    raise exception 'invalid coordinates' using errcode = '22023';
  end if;
  update spots
  set location = ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
      location_source = coalesce(nullif(p_source, ''), 'town_centroid')
  where id = p_spot_id;
  if not found then
    raise exception 'spot not found' using errcode = 'P0002';
  end if;
end;
$$;

grant execute on function seed_spot_location(uuid, double precision, double precision, text) to service_role;
