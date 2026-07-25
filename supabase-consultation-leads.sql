-- Run this in the Supabase SQL Editor for the project used by the website.
-- The public website can create leads, but cannot read, edit, or delete them.

create table if not exists public.consultation_leads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  email text not null check (char_length(btrim(email)) between 3 and 254),
  service text check (service is null or char_length(service) <= 100),
  message text check (message is null or char_length(message) <= 4000),
  source text not null default 'website' check (source = 'website'),
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.consultation_leads enable row level security;

grant usage on schema public to anon, authenticated;
grant insert on table public.consultation_leads to anon, authenticated;

drop policy if exists "Public website can create consultation leads" on public.consultation_leads;
create policy "Public website can create consultation leads"
  on public.consultation_leads
  for insert
  to anon, authenticated
  with check (source = 'website');

