-- Home court details and an optional private address.
--
--   * home_courts.access: how a player gets on that court (member, guest or
--     public court), so booking rules can be worked out later.
--   * home_courts.listed: whether other players can see you at that court
--     (on its page and in partner search). Turn it off to keep a court to
--     yourself; turn it on to find other players from your club.
--   * player_addresses: an optional street address, readable only by its
--     owner. It centers court searches and, if the player opts in
--     (use_as_home), counts as a home spot in partner search. Other players
--     only ever see the area name (for example "North Park, San Diego") and a
--     distance rounded to the mile, never the address or coordinates.

alter table public.home_courts
  add column access text check (access in ('member', 'guest', 'public')),
  add column listed boolean not null default true;

-- Unlisted courts are visible only to their owner.
alter policy "see home courts of visible players" on public.home_courts
  using (
    (listed or profile_id = (select auth.uid()))
    and exists (select 1 from public.profiles p where p.id = profile_id)
  );

-- Players may change only the access and listing of their own home courts.
revoke update on public.home_courts from authenticated;
grant update (access, listed) on public.home_courts to authenticated;
create policy "update own home courts" on public.home_courts
  for update to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

create table public.player_addresses (
  profile_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  address text not null check (char_length(address) between 3 and 200),
  area text check (char_length(area) <= 80),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  use_as_home boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.player_addresses enable row level security;
revoke all on public.player_addresses from anon;

create policy "see own address" on public.player_addresses
  for select to authenticated using (profile_id = (select auth.uid()));
create policy "add own address" on public.player_addresses
  for insert to authenticated with check (profile_id = (select auth.uid()));
create policy "change own address" on public.player_addresses
  for update to authenticated
  using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
create policy "remove own address" on public.player_addresses
  for delete to authenticated using (profile_id = (select auth.uid()));

-- Players whose home spot (their address, opted in) is near a point.
-- Security definer because addresses are private; it only returns the
-- player id, area name and whole miles, and applies the same visibility
-- rules as profiles (discoverable, not blocked either way, not you).
create or replace function public.players_near_home(
  near_lat double precision,
  near_lng double precision,
  radius_miles double precision default 15
)
returns table (id uuid, area text, miles integer)
language sql stable security definer set search_path = '' as $$
  select a.profile_id, a.area, d.miles
  from public.player_addresses a
  join public.profiles p on p.id = a.profile_id
  cross join lateral (
    select greatest(1, round(
      extensions.st_distance(
        extensions.st_setsrid(extensions.st_makepoint(a.lng, a.lat), 4326)::extensions.geography,
        extensions.st_setsrid(extensions.st_makepoint(near_lng, near_lat), 4326)::extensions.geography
      ) / 1609.344
    ))::integer as miles
  ) d
  where a.use_as_home
    and p.discoverable
    and (select auth.uid()) is not null
    and a.profile_id <> (select auth.uid())
    and not private.blocked_between((select auth.uid()), a.profile_id)
    and extensions.st_dwithin(
      extensions.st_setsrid(extensions.st_makepoint(a.lng, a.lat), 4326)::extensions.geography,
      extensions.st_setsrid(extensions.st_makepoint(near_lng, near_lat), 4326)::extensions.geography,
      least(radius_miles, 100) * 1609.344
    )
  order by d.miles
  limit 100;
$$;
revoke all on function public.players_near_home(double precision, double precision, double precision) from public, anon;
grant execute on function public.players_near_home(double precision, double precision, double precision) to authenticated;

-- The area name of a player's home spot, if they use one and you can see them.
create or replace function public.home_area_of(player uuid)
returns text
language sql stable security definer set search_path = '' as $$
  select a.area
  from public.player_addresses a
  join public.profiles p on p.id = a.profile_id
  where a.profile_id = player
    and a.use_as_home
    and (select auth.uid()) is not null
    and (p.id = (select auth.uid())
      or (p.discoverable and not private.blocked_between((select auth.uid()), p.id)));
$$;
revoke all on function public.home_area_of(uuid) from public, anon;
grant execute on function public.home_area_of(uuid) to authenticated;
