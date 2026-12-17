-- Seed the categories shown on the public Newsroom; article category metadata is unchanged.
insert into public.pccs_settings (key, value, description, updated_at)
values (
  'newsroom_visible_categories',
  '["Company News","People","Community & Sustainability","Safety & Training"]',
  'Ordered category list shown on the public Newsroom',
  now()
)
on conflict (key) do update
set value = excluded.value,
    description = excluded.description,
    updated_at = now();

-- The deploy snapshot uses the anon key. Expose only this public setting;
-- sensitive settings such as github_dispatch_token remain authenticated-only.
grant select on public.pccs_settings to anon;

drop policy if exists "Anon can read public newsroom settings" on public.pccs_settings;
create policy "Anon can read public newsroom settings"
  on public.pccs_settings
  for select
  to anon
  using (key = 'newsroom_visible_categories');
