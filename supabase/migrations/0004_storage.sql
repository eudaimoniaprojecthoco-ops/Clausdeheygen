-- Storage buckets for contestant media. File-size ceilings are enforced both
-- client-side (src/app/contestants/new/page.tsx) and here via
-- file_size_limit — set these to match whatever the client enforces.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('contestant-photos', 'contestant-photos', true, 8388608, array['image/png', 'image/jpeg', 'image/webp']),
  ('contestant-videos', 'contestant-videos', true, 314572800, array['video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do nothing;

-- Public read (video/photo URLs are shown on public contestant pages)
create policy "public read contestant photos" on storage.objects
  for select using (bucket_id = 'contestant-photos');
create policy "public read contestant videos" on storage.objects
  for select using (bucket_id = 'contestant-videos');

-- Authenticated users may only upload into a folder prefixed with their own
-- user id (path convention: `${user.id}/...`), so one user can never
-- overwrite or fill another user's storage quota.
create policy "users upload own contestant photos" on storage.objects
  for insert with check (
    bucket_id = 'contestant-photos'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "users upload own contestant videos" on storage.objects
  for insert with check (
    bucket_id = 'contestant-videos'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );
