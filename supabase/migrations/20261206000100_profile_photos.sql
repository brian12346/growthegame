-- Profile photos.
--
-- Photos live in a PRIVATE storage bucket. The site shows them through
-- short-lived signed URLs, so the same rules as profiles apply: only
-- signed-in players can see a photo, and only if they can see its profile
-- (not hidden, not blocked either way).
--
-- Each player can only write inside their own folder: avatars/<user id>/...
-- The browser resizes photos to 256x256 WebP (JPEG on browsers that can't
-- make WebP) before upload, which also
-- strips location data (EXIF) that phone photos often carry.

alter table public.profiles
  add column avatar_path text
    check (avatar_path is null or avatar_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9_-]{1,64}\.(webp|jpg)$');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 262144, array['image/webp', 'image/jpeg'])
on conflict (id) do nothing;

create policy "players upload their own photos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "players delete their own photos" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Visible exactly when the profile using the photo is visible to you
-- (the subquery runs under the profiles RLS rules), plus your own files.
create policy "see photos of visible players" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'avatars'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or exists (select 1 from public.profiles p where p.avatar_path = storage.objects.name)
    )
  );

create index profiles_avatar_path_idx on public.profiles (avatar_path) where avatar_path is not null;
