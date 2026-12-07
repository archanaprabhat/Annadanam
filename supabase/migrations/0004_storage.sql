-- Public photo bucket. The bucket itself enforces the 5 MB / image-only limit.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'spot-photos',
  'spot-photos',
  true,
  5242880,
  array['image/jpeg','image/png','image/webp','image/heic','image/heif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "spot_photos_public_read" on storage.objects
  for select using (bucket_id = 'spot-photos');

create policy "spot_photos_auth_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'spot-photos' and auth.role() = 'authenticated');

create policy "spot_photos_admin_delete" on storage.objects
  for delete using (bucket_id = 'spot-photos' and is_admin());
