-- Studiary schema
-- Run this once in the Supabase SQL editor (Dashboard → SQL → New query).
-- Then turn OFF email confirmation so new accounts can sign in immediately:
-- Authentication → Sign In / Providers → Email → Confirm email.

create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  session_date date not null,
  start_time time not null,
  end_time time not null,
  duration_minutes integer not null,
  location_name text not null,
  rating integer not null check (rating between 1 and 10),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.entry_elements (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  content text not null default '',
  x double precision not null default 8,
  y double precision not null default 8,
  w double precision,
  h double precision,
  font_size double precision,
  rotation double precision not null default 0,
  z_index integer not null default 1
);

-- Safe to re-run. Adds text-box size columns on databases created before they existed.
alter table public.entry_elements add column if not exists w double precision;
alter table public.entry_elements add column if not exists h double precision;
alter table public.entry_elements add column if not exists font_size double precision;

create index if not exists locations_user_idx on public.locations (user_id);
create index if not exists sessions_user_idx on public.sessions (user_id, session_date);
create index if not exists entry_elements_session_idx on public.entry_elements (session_id);

alter table public.locations enable row level security;
alter table public.sessions enable row level security;
alter table public.entry_elements enable row level security;

drop policy if exists "locations_own" on public.locations;
drop policy if exists "sessions_own" on public.sessions;
drop policy if exists "elements_own" on public.entry_elements;

create policy "locations_own" on public.locations
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "sessions_own" on public.sessions
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "elements_own" on public.entry_elements
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on public.locations to authenticated;
grant select, insert, update, delete on public.sessions to authenticated;
grant select, insert, update, delete on public.entry_elements to authenticated;
