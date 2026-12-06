-- Court reviews and court photos: what players add on top of the open court data.
--
-- Rules this schema enforces:
--   * Anyone can read visible reviews and approved photos (they're part of the
--     court pages). Anonymous visitors never see who wrote them: the user_id
--     column isn't granted to them, and photo file names don't contain it.
--   * Only signed-in players can post. One review per player per court, which
--     they can edit or delete. Photos can be deleted by whoever posted them.
--   * Reviews go live right away. Photos wait for a reviewer (status
--     'pending' -> 'approved') before anyone else sees them.
--   * Anything that 3 different players report is hidden until a reviewer
--     looks at it. Reports are readable by nobody through the API.
--   * Daily limits: 20 reviews and 20 photos per player, and at most
--     10 photos per player per court.
--   * Reviews can't contain links (cuts spam).
--   * Signed-in players don't see reviews from players they blocked or who
--     blocked them.
--
-- Photo location data: the browser redraws every photo (which drops EXIF/GPS),
-- and the server strips any metadata that's left before upload
-- (src/lib/image-metadata.ts), so stored files carry no location.
--
-- Needs the player_profiles migration first (private schema, blocks).

-- ------------------------------------------------------------------- reviews

create table public.court_reviews (
  id bigint generated always as identity primary key,
  facility_id bigint not null references public.facilities (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text check (char_length(body) <= 1500 and body !~* '(https?://|www\.)'),
  -- Conditions the player saw, from a fixed list (see src/lib/review-options.ts).
  tags text[] not null default '{}' check (
    cardinality(tags) <= 12
    and tags <@ array[
      'surface_good', 'surface_worn', 'surface_cracked',
      'nets_good', 'nets_worn', 'nets_missing',
      'lights_work', 'lights_broken',
      'usually_open', 'sometimes_wait', 'often_busy',
      'restrooms', 'water', 'parking', 'windscreens', 'shade',
      'backboard', 'pickleball_lines'
    ]::text[]
  ),
  -- visible: shown. hidden: reported 3 times, waiting for a reviewer.
  -- removed: a reviewer took it down.
  status text not null default 'visible' check (status in ('visible', 'hidden', 'removed')),
  report_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (facility_id, user_id)
);

create index court_reviews_facility_idx on public.court_reviews (facility_id, created_at desc)
  where status = 'visible';
create index court_reviews_user_idx on public.court_reviews (user_id, created_at);
create index court_reviews_hidden_idx on public.court_reviews (created_at) where status = 'hidden';

create trigger court_reviews_touch before update on public.court_reviews
  for each row execute function private.touch_updated_at();

-- -------------------------------------------------------------------- photos

create table public.court_photos (
  id bigint generated always as identity primary key,
  facility_id bigint not null references public.facilities (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- File in the court-photos bucket: <facility id>/<random uuid>.<webp|jpg>
  path text not null unique
    check (path ~ '^[0-9]{1,18}/[0-9a-f-]{36}\.(webp|jpg)$'),
  caption text check (char_length(caption) <= 200 and caption !~* '(https?://|www\.)'),
  width integer check (width between 1 and 4000),
  height integer check (height between 1 and 4000),
  -- pending: waiting for a reviewer. approved: shown. hidden: reported 3 times.
  -- rejected: a reviewer said no (delete the file too).
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'hidden', 'rejected')),
  report_count integer not null default 0,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check (split_part(path, '/', 1) = facility_id::text)
);

create index court_photos_facility_idx on public.court_photos (facility_id, created_at desc)
  where status = 'approved';
create index court_photos_pending_idx on public.court_photos (created_at) where status in ('pending', 'hidden');
create index court_photos_user_idx on public.court_photos (user_id, created_at);

-- ------------------------------------------------------------------- reports

create table public.content_reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  review_id bigint references public.court_reviews (id) on delete cascade,
  photo_id bigint references public.court_photos (id) on delete cascade,
  reason text not null check (reason in ('wrong_court', 'spam', 'offensive', 'personal_info', 'other')),
  details text check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'reviewed', 'actioned')),
  created_at timestamptz not null default now(),
  check (num_nonnulls(review_id, photo_id) = 1)
);

create unique index content_reports_once_review on public.content_reports (reporter_id, review_id) where review_id is not null;
create unique index content_reports_once_photo on public.content_reports (reporter_id, photo_id) where photo_id is not null;
create index content_reports_open_idx on public.content_reports (created_at) where status = 'open';

-- ------------------------------------------------------------ limits & hiding

create or replace function private.limit_court_content()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_table_name = 'court_reviews' then
    if (
      select count(*) from public.court_reviews
      where user_id = new.user_id and created_at > now() - interval '1 day'
    ) >= 20 then
      raise exception 'You''ve written a lot of reviews today. You can add more tomorrow.';
    end if;
  else
    if (
      select count(*) from public.court_photos
      where user_id = new.user_id and created_at > now() - interval '1 day'
    ) >= 20 then
      raise exception 'You''ve added a lot of photos today. You can add more tomorrow.';
    end if;
    if (
      select count(*) from public.court_photos
      where user_id = new.user_id and facility_id = new.facility_id and status <> 'rejected'
    ) >= 10 then
      raise exception 'You can add up to 10 photos of each court.';
    end if;
  end if;
  return new;
end $$;

create trigger court_reviews_limit before insert on public.court_reviews
  for each row execute function private.limit_court_content();
create trigger court_photos_limit before insert on public.court_photos
  for each row execute function private.limit_court_content();

-- Counts each report on its review or photo, and hides it at 3 reports.
-- Runs as the table owner because reporters can't update other players' posts.
create or replace function private.count_content_report()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.review_id is not null then
    update public.court_reviews
      set report_count = report_count + 1,
          status = case when report_count + 1 >= 3 and status = 'visible' then 'hidden' else status end
      where id = new.review_id;
  else
    update public.court_photos
      set report_count = report_count + 1,
          status = case when report_count + 1 >= 3 and status = 'approved' then 'hidden' else status end
      where id = new.photo_id;
  end if;
  return new;
end $$;

revoke all on function private.count_content_report() from public, anon, authenticated;

create trigger content_reports_count after insert on public.content_reports
  for each row execute function private.count_content_report();

-- Players can't report their own posts, or more than 30 times a day.
create or replace function private.check_content_report()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.court_reviews where id = new.review_id and user_id = new.reporter_id
    union all
    select 1 from public.court_photos where id = new.photo_id and user_id = new.reporter_id
  ) then
    raise exception 'You can''t report your own post.';
  end if;
  if (
    select count(*) from public.content_reports
    where reporter_id = new.reporter_id and created_at > now() - interval '1 day'
  ) >= 30 then
    raise exception 'Thanks for all the reports! You can send more tomorrow.';
  end if;
  return new;
end $$;

revoke all on function private.check_content_report() from public, anon, authenticated;

create trigger content_reports_check before insert on public.content_reports
  for each row execute function private.check_content_report();

-- ----------------------------------------------------------------------- RLS

alter table public.court_reviews enable row level security;
alter table public.court_photos enable row level security;
alter table public.content_reports enable row level security;

revoke all on public.court_reviews, public.court_photos, public.content_reports from anon, authenticated;

-- Anonymous visitors: no user_id.
grant select (id, facility_id, rating, body, tags, status, created_at, updated_at)
  on public.court_reviews to anon;
grant select (id, facility_id, path, caption, width, height, status, created_at)
  on public.court_photos to anon;

grant select on public.court_reviews, public.court_photos to authenticated;
-- Status, report counts and review fields keep their defaults.
grant insert (facility_id, rating, body, tags) on public.court_reviews to authenticated;
grant update (rating, body, tags) on public.court_reviews to authenticated;
grant delete on public.court_reviews to authenticated;
grant insert (facility_id, path, caption, width, height) on public.court_photos to authenticated;
grant update (caption) on public.court_photos to authenticated;
grant delete on public.court_photos to authenticated;
grant insert (review_id, photo_id, reason, details) on public.content_reports to authenticated;

create policy "anyone sees visible reviews" on public.court_reviews
  for select to anon
  using (status = 'visible');

create policy "players see visible reviews and their own" on public.court_reviews
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (status = 'visible' and not private.blocked_between((select auth.uid()), user_id))
  );

create policy "review as yourself" on public.court_reviews
  for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'visible');

create policy "edit your own review" on public.court_reviews
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "delete your own review" on public.court_reviews
  for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "anyone sees approved photos" on public.court_photos
  for select to anon
  using (status = 'approved');

create policy "players see approved photos and their own" on public.court_photos
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (status = 'approved' and not private.blocked_between((select auth.uid()), user_id))
  );

create policy "add photos as yourself" on public.court_photos
  for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');

create policy "edit your own photo caption" on public.court_photos
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "delete your own photos" on public.court_photos
  for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "report as yourself" on public.content_reports
  for insert to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'open');

-- ------------------------------------------------------------------- storage

-- Public bucket: approved photos load straight from the CDN, so court pages
-- can be cached. A pending photo's file name is a random UUID that only its
-- uploader knows, and nobody can list the bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('court-photos', 'court-photos', true, 1048576, array['image/webp', 'image/jpeg'])
on conflict (id) do nothing;

-- A file can only be uploaded for a photo row the same player just created.
create policy "players upload files for their court photos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'court-photos'
    and exists (
      select 1 from public.court_photos p
      where p.path = storage.objects.name and p.user_id = (select auth.uid())
    )
  );

create policy "players delete their court photo files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'court-photos' and owner_id = (select auth.uid())::text);

-- Removing a file through the storage API also needs to see it.
create policy "players see their court photo files" on storage.objects
  for select to authenticated
  using (bucket_id = 'court-photos' and owner_id = (select auth.uid())::text);
