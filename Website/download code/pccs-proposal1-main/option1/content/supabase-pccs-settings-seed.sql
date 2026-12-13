-- pccs_settings
-- Key-value table for admin-only settings (e.g., GitHub dispatch token for the Publish button).
-- Read + write restricted to authenticated users via RLS; never readable by anon.

create table if not exists public.pccs_settings (
  key text primary key,
  value text,
  description text,
  updated_at timestamptz default now()
);

alter table public.pccs_settings enable row level security;

-- Give the authenticated role table-level privileges. RLS policies below
-- further restrict which rows they can touch.
grant select, insert, update, delete on public.pccs_settings to authenticated;

drop policy if exists "Authenticated users can read settings" on public.pccs_settings;
create policy "Authenticated users can read settings"
  on public.pccs_settings
  for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can modify settings" on public.pccs_settings;
create policy "Authenticated users can modify settings"
  on public.pccs_settings
  for all
  to authenticated
  using (true)
  with check (true);
