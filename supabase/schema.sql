-- VikaasGarh models — aligned with vik-web lib/types.ts
-- Run in Supabase SQL Editor.

-- Application (matches vik-web Application model)
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null,
  category text not null,
  project_title text not null,
  description text not null,
  created_at timestamptz not null default now()
);

create index if not exists applications_user_id_idx
  on public.applications (user_id);

create index if not exists applications_created_at_idx
  on public.applications (created_at desc);

alter table public.applications enable row level security;

drop policy if exists "Users can insert own applications"
  on public.applications;

create policy "Users can insert own applications"
  on public.applications
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can read own applications"
  on public.applications;

create policy "Users can read own applications"
  on public.applications
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Optional compatibility with earlier table name
create table if not exists public.roundtable_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null,
  category text not null,
  project_title text not null,
  description text not null,
  created_at timestamptz not null default now()
);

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

/*
Expected public read tables (already used by vg-website):

partners:
  id, partner_name, partner_logo_url, partner_website_url

roundtable_partners:
  partner_id, created_at  (+ FK to partners)

panelists:
  id, full_name, designation, organization, photo_url,
  linkedin_url, website_url, is_active, display_order, created_at

roundtables:
  id, roundtable_number, roundtable_name, slug, status,
  event_date, start_time, end_time, mode, fee_type, fee_amount,
  venue_or_platform, card_image_url, card_image_alt, recording_url
  (+ optional: description, publish_status)

roundtable_faqs:
  id, question, answer, is_active, display_order, created_at
*/
