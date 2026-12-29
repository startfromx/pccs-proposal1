-- Contact page content for the shared Supabase project.
create table if not exists public.pccs_contact (
  id uuid primary key default gen_random_uuid(),
  language text not null check (language in ('en', 'zh')),
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  unique (language)
);

insert into public.pccs_contact (language, content)
values
  ('en', '{"info_email":"info@pccsgroup.net","investors_email":"investors@pccsgroup.net","careers_email":"careers@pccsgroup.net","phone":"+60 7-456 8981","address":"Lot 1376, GM 127, Mukim Simpang Kanan, Jalan Kluang, 83000 Batu Pahat, Johor, Malaysia"}'::jsonb),
  ('zh', '{"info_email":"info@pccsgroup.net","investors_email":"investors@pccsgroup.net","careers_email":"careers@pccsgroup.net","phone":"+60 7-456 8981","address":"Lot 1376, GM 127, Mukim Simpang Kanan, Jalan Kluang, 83000 Batu Pahat, Johor, Malaysia"}'::jsonb)
on conflict (language) do nothing;

alter table public.pccs_contact enable row level security;
grant select on public.pccs_contact to anon, authenticated;
grant insert, update, delete on public.pccs_contact to authenticated;

drop policy if exists "Public can read contact content" on public.pccs_contact;
create policy "Public can read contact content" on public.pccs_contact
  for select to anon, authenticated using (true);

drop policy if exists "Approved admins can manage contact content" on public.pccs_contact;
create policy "Approved admins can manage contact content" on public.pccs_contact
  for all to authenticated
  using (public.pccs_is_admin())
  with check (public.pccs_is_admin());
