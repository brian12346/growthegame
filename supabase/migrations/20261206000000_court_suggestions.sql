-- Court suggestions: signed-in players propose fixes and additions to the
-- court data. Nothing here changes `facilities` directly. A reviewer reads
-- the queue, applies what checks out, and (for things OpenStreetMap tracks)
-- makes the same fix on OpenStreetMap so it survives the next data refresh.
-- See docs/court-suggestions.md.
--
-- Rules this schema enforces:
--   * Only signed-in players can suggest. Each suggestion records who made it.
--   * Players see only their own suggestions; nobody can edit or delete one
--     through the API, or set its review status.
--   * Proposed values are limited to a known list of fields and sizes.
--   * At most 30 suggestions per player per day.
--
-- Needs the player_profiles migration first (it creates the `private` schema).

create table public.court_suggestions (
  id bigint generated always as identity primary key,
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  -- edit: fix details of a facility. new: a facility we don't have.
  -- closed: the courts are gone or permanently closed.
  kind text not null check (kind in ('edit', 'new', 'closed')),
  facility_id bigint references public.facilities (id) on delete cascade,
  -- Where the courts are (required for new ones).
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  -- Only the fields the player changed, e.g. {"lighted_count": 4, "hours": "..."}.
  changes jsonb not null default '{}'::jsonb
    check (jsonb_typeof(changes) = 'object')
    check (octet_length(changes::text) <= 4000)
    check (
      (changes - array[
        'name', 'access', 'court_count', 'lighted_count', 'surface', 'fee',
        'hours', 'booking', 'reservation_url', 'booking_notes', 'website', 'phone'
      ]) = '{}'::jsonb
    ),
  note text check (char_length(note) <= 1000),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'rejected', 'duplicate')),
  reviewer_note text,
  reviewed_at timestamptz,
  -- Set when an accepted fix has also been made on OpenStreetMap.
  osm_changeset bigint,
  created_at timestamptz not null default now(),
  check (kind = 'new' or facility_id is not null),
  check (kind <> 'new' or (lat is not null and lng is not null)),
  check (kind <> 'edit' or changes <> '{}'::jsonb or note is not null)
);

create index court_suggestions_pending_idx on public.court_suggestions (created_at)
  where status = 'pending';
create index court_suggestions_facility_idx on public.court_suggestions (facility_id);
create index court_suggestions_user_idx on public.court_suggestions (user_id, created_at);

create or replace function private.limit_court_suggestions()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (
    select count(*) from public.court_suggestions
    where user_id = new.user_id and created_at > now() - interval '1 day'
  ) >= 30 then
    raise exception 'Thanks for all the help! You can send more suggestions tomorrow.';
  end if;
  return new;
end $$;

create trigger court_suggestions_limit before insert on public.court_suggestions
  for each row execute function private.limit_court_suggestions();

-- ----------------------------------------------------------------------- RLS

alter table public.court_suggestions enable row level security;

revoke all on public.court_suggestions from anon, authenticated;
-- Players may write only these columns; status and review fields keep their defaults.
grant insert (kind, facility_id, lat, lng, changes, note) on public.court_suggestions to authenticated;
grant select on public.court_suggestions to authenticated;

create policy "suggest as yourself" on public.court_suggestions
  for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');

create policy "see your own suggestions" on public.court_suggestions
  for select to authenticated
  using (user_id = (select auth.uid()));
