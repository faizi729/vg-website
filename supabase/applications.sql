-- Run this in Supabase SQL Editor once.
-- Enables authenticated users to submit Roundtable applications.

create table if not exists public.roundtable_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null,
  category text not null,
  project_title text not null,
  description text not null,
  roundtable_slug text,
  created_at timestamptz not null default now()
);

create index if not exists roundtable_applications_user_id_idx
  on public.roundtable_applications (user_id);

create index if not exists roundtable_applications_created_at_idx
  on public.roundtable_applications (created_at desc);

alter table public.roundtable_applications enable row level security;

drop policy if exists "Users can insert own applications"
  on public.roundtable_applications;

create policy "Users can insert own applications"
  on public.roundtable_applications
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can read own applications"
  on public.roundtable_applications;

create policy "Users can read own applications"
  on public.roundtable_applications
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Optional: keep public read on listing tables (adjust if already set)
-- partners / panelists / roundtables / faqs should already allow anon SELECT.
