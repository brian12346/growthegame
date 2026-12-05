-- Player accounts: profiles, home courts, blocks and reports.
--
-- Privacy rules this schema enforces:
--   * Only signed-in players can see other players. Anonymous visitors see nothing.
--   * We never store a player's own location. Players pick public "home courts";
--     partner search is "players whose home courts are near X".
--   * Emails live only in auth.users, which the API never exposes.
--   * If either player blocked the other, neither can see the other.
--   * Reports can be written by their author but read by nobody through the API.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------- profiles

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 40),
  -- NTRP self-rating, 1.5 to 7.0 in half steps.
  ntrp numeric(2, 1) check (ntrp between 1.5 and 7.0 and ntrp * 2 = floor(ntrp * 2)),
  bio text check (char_length(bio) <= 300),
  plays text[] not null default '{}'
    check (plays <@ array['singles', 'doubles', 'hitting', 'drills']),
  availability text[] not null default '{}'
    check (availability <@ array[
      'weekday_mornings', 'weekday_daytime', 'weekday_evenings',
      'weekend_mornings', 'weekend_afternoons', 'weekend_evenings'
    ]),
  -- Off = hidden from partner search and court pages.
  discoverable boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();

-- --------------------------------------------------------------- home courts

create table public.home_courts (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  facility_id bigint not null references public.facilities (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profile_id, facility_id)
);
create index home_courts_facility_idx on public.home_courts (facility_id);

create or replace function private.limit_home_courts()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.home_courts where profile_id = new.profile_id) >= 5 then
    raise exception 'You can pick up to 5 home courts';
  end if;
  return new;
end $$;

create trigger home_courts_limit before insert on public.home_courts
  for each row execute function private.limit_home_courts();

-- -------------------------------------------------------------------- blocks

create table public.blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index blocks_blocked_idx on public.blocks (blocked_id);

-- True if either player blocked the other. Security definer so it can see
-- blocks made *by the other player*, which RLS hides from the caller.
create or replace function private.blocked_between(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;
revoke all on function private.blocked_between(uuid, uuid) from public, anon;
grant execute on function private.blocked_between(uuid, uuid) to authenticated;

-- ------------------------------------------------------------------- reports

create table public.reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null default auth.uid() references auth.users (id) on delete set null,
  reported_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (reason in ('harassment', 'spam', 'fake_profile', 'inappropriate', 'safety', 'other')),
  details text check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'reviewed', 'actioned')),
  created_at timestamptz not null default now(),
  check (reporter_id <> reported_id)
);

-- ----------------------------------------------------------------------- RLS

alter table public.profiles enable row level security;
alter table public.home_courts enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;

revoke all on public.profiles, public.home_courts, public.blocks, public.reports from anon;

create policy "see own profile and visible players" on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or (discoverable and not private.blocked_between((select auth.uid()), id))
  );
create policy "create own profile" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
create policy "update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "delete own profile" on public.profiles
  for delete to authenticated using (id = (select auth.uid()));

-- A home court is visible exactly when its player's profile is.
create policy "see home courts of visible players" on public.home_courts
  for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = profile_id));
create policy "add own home courts" on public.home_courts
  for insert to authenticated with check (profile_id = (select auth.uid()));
create policy "remove own home courts" on public.home_courts
  for delete to authenticated using (profile_id = (select auth.uid()));

create policy "see own blocks" on public.blocks
  for select to authenticated using (blocker_id = (select auth.uid()));
create policy "block someone" on public.blocks
  for insert to authenticated with check (blocker_id = (select auth.uid()));
create policy "unblock someone" on public.blocks
  for delete to authenticated using (blocker_id = (select auth.uid()));

-- Write-only: players can file reports but nobody reads them through the API.
-- Review them in the Supabase dashboard (or with the service role).
create policy "file a report" on public.reports
  for insert to authenticated with check (reporter_id = (select auth.uid()));
revoke select, update, delete on public.reports from authenticated;

-- -------------------------------------------------------- partner search RPC

-- Players with a home court within radius_miles of a point, nearest first,
-- one row per player (their closest home court). Runs as the caller, so all
-- the RLS rules above (discoverable, blocks) apply.
create or replace function public.players_near(
  near_lat double precision,
  near_lng double precision,
  radius_miles double precision default 15,
  max_results integer default 50
)
returns table (
  id uuid,
  display_name text,
  ntrp numeric,
  bio text,
  plays text[],
  availability text[],
  court_name text,
  court_slug text,
  court_city text,
  miles double precision
)
language sql stable security invoker set search_path = '' as $$
  select * from (
    select distinct on (p.id)
      p.id, p.display_name, p.ntrp, p.bio, p.plays, p.availability,
      f.name, f.slug, f.city,
      extensions.st_distance(
        f.geog,
        extensions.st_setsrid(extensions.st_makepoint(near_lng, near_lat), 4326)::extensions.geography
      ) / 1609.344 as miles
    from public.profiles p
    join public.home_courts h on h.profile_id = p.id
    join public.facilities f on f.id = h.facility_id
    where p.id <> (select auth.uid())
      and extensions.st_dwithin(
        f.geog,
        extensions.st_setsrid(extensions.st_makepoint(near_lng, near_lat), 4326)::extensions.geography,
        least(radius_miles, 100) * 1609.344
      )
    order by p.id, miles
  ) nearest
  order by miles
  limit least(max_results, 100);
$$;
revoke all on function public.players_near(double precision, double precision, double precision, integer) from public, anon;
grant execute on function public.players_near(double precision, double precision, double precision, integer) to authenticated;
