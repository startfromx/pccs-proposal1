-- PCCS Global Footprint CMS: section header (singleton) + 6 country cards +
-- 14 company rows. Powers the "Global Footprint" grid on
-- option1/pages/group.html (EN) and option1/pages/group-cn.html (CN).
-- Run this in Supabase Dashboard > SQL Editor.

create table if not exists public.pccs_global_footprint_header (
  id uuid primary key default gen_random_uuid(),
  kicker_en text not null default 'Global Footprint',
  kicker_zh text not null default '全球布局',
  headline_en text not null default '',
  headline_zh text not null default '',
  description_en text not null default '',
  description_zh text not null default '',
  published boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.pccs_global_footprint_countries (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  modifier_class text not null default '',
  card_number text not null default '',
  sort_order integer not null default 0,
  location_en text not null default '',
  location_zh text not null default '',
  role_en text not null default '',
  role_zh text not null default '',
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pccs_global_footprint_companies (
  id uuid primary key default gen_random_uuid(),
  country_slug text not null references public.pccs_global_footprint_countries(slug) on update cascade on delete restrict,
  sort_order integer not null default 0,
  unit_label_en text not null default '',
  unit_label_zh text not null default '',
  company_name text not null default '',
  address_en text not null default '',
  address_zh text not null default '',
  logo_image_url text not null default '',
  logo_alt text not null default '',
  logo_variant text not null default ''
    check (logo_variant in ('', 'wide', 'thirty-three')),
  primary_link_en text not null default '',
  primary_link_zh text not null default '',
  website_url text not null default '',
  show_detail_address boolean not null default false,
  show_detail_phone boolean not null default false,
  show_detail_email boolean not null default false,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists pccs_global_footprint_countries_sort_idx
  on public.pccs_global_footprint_countries (sort_order);

create index if not exists pccs_global_footprint_companies_order_idx
  on public.pccs_global_footprint_companies (country_slug, sort_order);

alter table public.pccs_global_footprint_header    enable row level security;
alter table public.pccs_global_footprint_countries enable row level security;
alter table public.pccs_global_footprint_companies enable row level security;

grant select on
  public.pccs_global_footprint_header,
  public.pccs_global_footprint_countries,
  public.pccs_global_footprint_companies
  to anon, authenticated;
grant insert, update, delete on
  public.pccs_global_footprint_header,
  public.pccs_global_footprint_countries,
  public.pccs_global_footprint_companies
  to authenticated;

drop policy if exists "Public can read published footprint header" on public.pccs_global_footprint_header;
create policy "Public can read published footprint header" on public.pccs_global_footprint_header
  for select using (published = true);
drop policy if exists "Authenticated can manage footprint header" on public.pccs_global_footprint_header;
create policy "Authenticated can manage footprint header" on public.pccs_global_footprint_header
  for all to authenticated using (true) with check (true);

drop policy if exists "Public can read published footprint countries" on public.pccs_global_footprint_countries;
create policy "Public can read published footprint countries" on public.pccs_global_footprint_countries
  for select using (published = true);
drop policy if exists "Authenticated can manage footprint countries" on public.pccs_global_footprint_countries;
create policy "Authenticated can manage footprint countries" on public.pccs_global_footprint_countries
  for all to authenticated using (true) with check (true);

drop policy if exists "Public can read published footprint companies" on public.pccs_global_footprint_companies;
create policy "Public can read published footprint companies" on public.pccs_global_footprint_companies
  for select using (published = true);
drop policy if exists "Authenticated can manage footprint companies" on public.pccs_global_footprint_companies;
create policy "Authenticated can manage footprint companies" on public.pccs_global_footprint_companies
  for all to authenticated using (true) with check (true);

create or replace function public.set_pccs_global_footprint_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists pccs_global_footprint_header_updated_at on public.pccs_global_footprint_header;
create trigger pccs_global_footprint_header_updated_at
before update on public.pccs_global_footprint_header
for each row execute function public.set_pccs_global_footprint_updated_at();

drop trigger if exists pccs_global_footprint_countries_updated_at on public.pccs_global_footprint_countries;
create trigger pccs_global_footprint_countries_updated_at
before update on public.pccs_global_footprint_countries
for each row execute function public.set_pccs_global_footprint_updated_at();

drop trigger if exists pccs_global_footprint_companies_updated_at on public.pccs_global_footprint_companies;
create trigger pccs_global_footprint_companies_updated_at
before update on public.pccs_global_footprint_companies
for each row execute function public.set_pccs_global_footprint_updated_at();

-- Ensure the shared pccs-media bucket + policies exist (created by other
-- scripts too; this is a safe rerun).
insert into storage.buckets (id, name, public)
values ('pccs-media', 'pccs-media', true)
on conflict (id) do nothing;

drop policy if exists "Public can read PCCS media" on storage.objects;
create policy "Public can read PCCS media" on storage.objects
  for select using (bucket_id = 'pccs-media');
drop policy if exists "Authenticated can manage PCCS media" on storage.objects;
create policy "Authenticated can manage PCCS media" on storage.objects
  for all to authenticated using (bucket_id = 'pccs-media') with check (bucket_id = 'pccs-media');

notify pgrst, 'reload schema';
