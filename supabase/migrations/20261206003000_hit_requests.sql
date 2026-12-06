-- Hit requests: one player asks another to play, the other accepts or
-- declines, and once accepted the two can message each other on the site.
-- Emails are never shared.
--
-- Rules (enforced here, not just in the app):
--   * Only the two players in a request can see it and its messages.
--   * You can only ask players whose profile you can see (not hidden, not blocked).
--   * A block either way hides the request and stops new messages.
--   * One open request per pair of players, and at most 10 new requests a day.
--   * The person asked accepts or declines; either player can cancel.
--   * Messages only after a request is accepted, at most 60 an hour.

create table public.hit_requests (
  id bigint generated always as identity primary key,
  from_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  to_id uuid not null references public.profiles (id) on delete cascade,
  message text check (char_length(message) <= 500),
  proposed_when text check (char_length(proposed_when) <= 100),
  facility_id bigint references public.facilities (id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (from_id <> to_id)
);
create index hit_requests_to_idx on public.hit_requests (to_id, status, created_at desc);
create index hit_requests_from_idx on public.hit_requests (from_id, created_at desc);

create table public.hit_messages (
  id bigint generated always as identity primary key,
  request_id bigint not null references public.hit_requests (id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index hit_messages_request_idx on public.hit_messages (request_id, created_at);

-- New requests: one open request per pair, 10 a day per sender.
create or replace function private.check_new_hit_request()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.hit_requests r
    where r.status in ('pending', 'accepted')
      and ((r.from_id = new.from_id and r.to_id = new.to_id)
        or (r.from_id = new.to_id and r.to_id = new.from_id))
  ) then
    raise exception 'You already have an open request with this player' using errcode = 'P0001';
  end if;
  if (select count(*) from public.hit_requests r
      where r.from_id = new.from_id and r.created_at > now() - interval '1 day') >= 10 then
    raise exception 'You can send up to 10 requests a day' using errcode = 'P0001';
  end if;
  new.status := 'pending';
  new.created_at := now();
  new.responded_at := null;
  return new;
end $$;

create trigger hit_requests_check_new before insert on public.hit_requests
  for each row execute function private.check_new_hit_request();

-- Changes: only the status moves, and only in allowed ways.
create or replace function private.check_hit_request_change()
returns trigger language plpgsql set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if new.from_id <> old.from_id or new.to_id <> old.to_id
     or new.message is distinct from old.message
     or new.proposed_when is distinct from old.proposed_when
     or new.facility_id is distinct from old.facility_id
     or new.created_at <> old.created_at then
    raise exception 'Only the status of a request can change';
  end if;
  if new.status = old.status then
    return new;
  end if;
  if not (
    (old.status = 'pending' and new.status in ('accepted', 'declined') and me = old.to_id)
    or (old.status = 'pending' and new.status = 'cancelled' and me = old.from_id)
    or (old.status = 'accepted' and new.status = 'cancelled' and me in (old.from_id, old.to_id))
  ) then
    raise exception 'That change isn''t allowed';
  end if;
  new.responded_at := now();
  return new;
end $$;

create trigger hit_requests_check_change before update on public.hit_requests
  for each row execute function private.check_hit_request_change();

create or replace function private.limit_hit_messages()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.hit_messages m
      where m.sender_id = new.sender_id and m.created_at > now() - interval '1 hour') >= 60 then
    raise exception 'You''re sending messages too fast. Try again in a bit.' using errcode = 'P0001';
  end if;
  new.created_at := now();
  return new;
end $$;

create trigger hit_messages_limit before insert on public.hit_messages
  for each row execute function private.limit_hit_messages();

alter table public.hit_requests enable row level security;
alter table public.hit_messages enable row level security;
revoke all on public.hit_requests, public.hit_messages from anon;
revoke delete on public.hit_requests, public.hit_messages from authenticated;
revoke update on public.hit_messages from authenticated;

create policy "see your own requests" on public.hit_requests
  for select to authenticated
  using (
    (select auth.uid()) in (from_id, to_id)
    and not private.blocked_between(from_id, to_id)
  );

create policy "ask players you can see" on public.hit_requests
  for insert to authenticated
  with check (
    from_id = (select auth.uid())
    and status = 'pending'
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()))
    -- runs under profiles RLS: hidden and blocked players aren't found
    and exists (select 1 from public.profiles p where p.id = to_id and p.discoverable)
    and not private.blocked_between(from_id, to_id)
  );

create policy "players in a request can update it" on public.hit_requests
  for update to authenticated
  using ((select auth.uid()) in (from_id, to_id) and not private.blocked_between(from_id, to_id))
  with check ((select auth.uid()) in (from_id, to_id));

create policy "see messages in your requests" on public.hit_messages
  for select to authenticated
  using (exists (select 1 from public.hit_requests r where r.id = request_id));

create policy "message once accepted" on public.hit_messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and exists (
      select 1 from public.hit_requests r
      where r.id = request_id and r.status = 'accepted'
        and (select auth.uid()) in (r.from_id, r.to_id)
    )
  );
