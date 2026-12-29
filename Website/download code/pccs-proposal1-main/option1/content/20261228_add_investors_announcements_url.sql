-- Shared public URL for the Company Announcements link on both Investors pages.
insert into public.pccs_settings (key, value, description, updated_at)
values (
  'investors_bursa_announcements_url',
  'https://my.bursamalaysia.com/market/market-updates/company-announcements',
  'Company announcements URL shown on the Investors page',
  now()
)
on conflict (key) do nothing;

-- The public snapshot job uses the anon key; expose only this non-sensitive setting.
grant select on public.pccs_settings to anon;
drop policy if exists "Anon can read investor announcements URL" on public.pccs_settings;
create policy "Anon can read investor announcements URL"
  on public.pccs_settings
  for select
  to anon
  using (key = 'investors_bursa_announcements_url');
