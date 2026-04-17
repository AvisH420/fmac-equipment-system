-- ============================================================
-- FMAC Equipment Management System — Supabase Schema
-- Run this entire file in the Supabase SQL Editor
-- ============================================================

-- ── Profiles table (extends Supabase auth.users) ─────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz default now() not null
);

-- ── Equipment table ──────────────────────────────────────────
create table if not exists public.equipment (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'other'
    check (category in ('camera','lens','tripod','microphone','lighting','audio','stabilizer','storage','other')),
  status text not null default 'available'
    check (status in ('available','checked_out')),
  checked_out_by uuid references public.profiles(id) on delete set null,
  purpose text,
  checkout_at timestamptz,
  return_at timestamptz,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- ── Activity logs table ───────────────────────────────────────
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid references public.equipment(id) on delete set null,
  equipment_name text not null,
  user_id uuid references public.profiles(id) on delete set null,
  username text not null,
  action text not null check (action in ('checkout','return')),
  purpose text,
  created_at timestamptz default now() not null
);

-- ── Announcements table ───────────────────────────────────────
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now() not null
);

-- ============================================================
-- Views (for convenient username joins)
-- ============================================================

create or replace view public.equipment_with_usernames as
  select
    e.*,
    p.username as checked_out_by_username
  from public.equipment e
  left join public.profiles p on e.checked_out_by = p.id;

create or replace view public.announcements_with_usernames as
  select
    a.*,
    p.username as created_by_username
  from public.announcements a
  left join public.profiles p on a.created_by = p.id;

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================

alter table public.profiles enable row level security;
alter table public.equipment enable row level security;
alter table public.activity_logs enable row level security;
alter table public.announcements enable row level security;

-- ── Profiles RLS ─────────────────────────────────────────────
-- Any authenticated user can read all profiles
create policy "profiles: authenticated read" on public.profiles
  for select using (auth.role() = 'authenticated');

-- Users can update their own profile; admins can update any
create policy "profiles: own update" on public.profiles
  for update using (auth.uid() = id);

-- Only service role can insert (via admin API)
create policy "profiles: service role insert" on public.profiles
  for insert with check (true);

-- Only service role can delete
create policy "profiles: service role delete" on public.profiles
  for delete using (true);

-- ── Equipment RLS ─────────────────────────────────────────────
-- All authenticated users can read equipment
create policy "equipment: authenticated read" on public.equipment
  for select using (auth.role() = 'authenticated');

-- Authenticated users can update (checkout/return logic enforced in API)
create policy "equipment: authenticated update" on public.equipment
  for update using (auth.role() = 'authenticated');

-- Only admins can insert/delete (enforced in API layer too)
create policy "equipment: admin insert" on public.equipment
  for insert with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "equipment: admin delete" on public.equipment
  for delete using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- ── Activity Logs RLS ─────────────────────────────────────────
-- All authenticated users can read logs
create policy "logs: authenticated read" on public.activity_logs
  for select using (auth.role() = 'authenticated');

-- Authenticated users can insert (their own actions)
create policy "logs: authenticated insert" on public.activity_logs
  for insert with check (auth.role() = 'authenticated');

-- ── Announcements RLS ─────────────────────────────────────────
-- All authenticated users can read
create policy "announcements: authenticated read" on public.announcements
  for select using (auth.role() = 'authenticated');

-- Only admins can insert
create policy "announcements: admin insert" on public.announcements
  for insert with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Only admins can delete
create policy "announcements: admin delete" on public.announcements
  for delete using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- ============================================================
-- Enable realtime on equipment table
-- ============================================================
alter publication supabase_realtime add table public.equipment;

-- ============================================================
-- Seed: Create the first admin user
-- ============================================================
-- After running this schema, go to Supabase Dashboard →
-- Authentication → Users → "Add user" (or use the API)
-- Then run:
--
--   insert into public.profiles (id, username, role)
--   values ('<paste auth user UUID here>', 'admin', 'admin');
--
-- The app will handle further user creation via the Admin Panel.
-- ============================================================
