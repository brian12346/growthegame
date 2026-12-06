-- Court data: facilities (places with tennis courts) and courts (one row per
-- court as mapped in OpenStreetMap).
--
-- This is the schema as it stands in the live database, written so it can
-- run on an empty database (Supabase preview branches, local development)
-- and is a no-op where the tables already exist. The live tables were built
-- up by this migration plus a few later ones whose data-loading pipeline
-- lives outside this repo (see the placeholder migrations after this one).
-- Data is loaded separately; this file creates no rows.

create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create table if not exists public.facilities (
  id bigint generated always as identity primary key,
  slug text unique,
  name text,
  access text not null default 'unknown'
    check (access in ('public', 'school', 'club', 'residential', 'private', 'unknown')),
  operator text,
  address text,
  city text,
  county text,
  zip text,
  state text not null default 'CA',
  lat double precision not null,
  lng double precision not null,
  geog extensions.geography(Point, 4326) generated always as (
    extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography
  ) stored,
  court_count int not null default 0,
  lighted_count int,
  indoor_count int,
  surfaces text[],
  fee text,
  reservation_url text,
  website text,
  phone text,
  source text not null default 'osm',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Stable identity used by the data loader.
  key text unique,
  -- school, parks, clubs, residential: what the courts sit inside.
  category text,
  -- Free text, e.g. "Mon-Sun 8 a.m.-10 p.m.".
  hours text,
  verified_source text,
  official_name text,
  pickleball_courts int,
  notes text,
  -- Set when this row was found to duplicate another facility.
  merged_into bigint,
  -- free, day_pass, members_only or unknown.
  play_policy text,
  logo_url text
);

create table if not exists public.courts (
  id bigint generated always as identity primary key,
  facility_id bigint references public.facilities (id) on delete set null,
  osm_type text not null,
  osm_id bigint not null,
  lat double precision not null,
  lng double precision not null,
  surface text,
  lit boolean,
  indoor boolean,
  access_raw text,
  tags jsonb,
  created_at timestamptz not null default now(),
  state text,
  unique (osm_type, osm_id)
);

create index if not exists facilities_geog_idx on public.facilities using gist (geog);
create index if not exists facilities_city_idx on public.facilities (city);
create index if not exists facilities_county_idx on public.facilities (county);
create index if not exists facilities_access_idx on public.facilities (access);
create index if not exists courts_facility_idx on public.courts (facility_id);

alter table public.facilities enable row level security;
alter table public.courts enable row level security;

-- Court data is public: anyone can read it, nobody can write it through the API.
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'facilities' and policyname = 'public read facilities') then
    create policy "public read facilities" on public.facilities for select using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'courts' and policyname = 'public read courts') then
    create policy "public read courts" on public.courts for select using (true);
  end if;
end $$;
