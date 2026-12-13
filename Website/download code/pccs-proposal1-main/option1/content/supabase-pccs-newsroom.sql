-- PCCS Newsroom CMS: one shared record with bilingual copy and ordered content blocks.
create table if not exists public.pccs_news_articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  status text not null default 'draft' check (status in ('draft', 'review', 'published', 'archived')),
  category text not null default 'company' check (category in ('company', 'people', 'community', 'training', 'letters', 'notice')),
  country text not null default 'GROUP' check (country = 'GROUP' or country ~ '^[A-Z]{2}$'),
  event_date date,
  published_at timestamptz,
  featured boolean not null default false,
  cover_image_url text,
  cover_alt_en text not null default '',
  cover_alt_zh text not null default '',
  title_en text not null default '',
  title_zh text not null default '',
  excerpt_en text not null default '',
  excerpt_zh text not null default '',
  body_en jsonb not null default '[]'::jsonb check (jsonb_typeof(body_en) = 'array'),
  body_zh jsonb not null default '[]'::jsonb check (jsonb_typeof(body_zh) = 'array'),
  seo_title_en text not null default '',
  seo_title_zh text not null default '',
  seo_description_en text not null default '',
  seo_description_zh text not null default '',
  source_filename text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keep this file safe to rerun when the newsroom table was created before
-- country tagging was introduced.
alter table public.pccs_news_articles
  add column if not exists country text not null default 'GROUP';
alter table public.pccs_news_articles
  add column if not exists event_date date;

alter table public.pccs_news_articles
  drop constraint if exists pccs_news_articles_country_check;

update public.pccs_news_articles
set country = case lower(country)
  when 'group' then 'GROUP'
  when 'malaysia' then 'MY'
  when 'cambodia' then 'KH'
  when 'china' then 'CN'
  when 'vietnam' then 'VN'
  else case when country ~* '^[a-z]{2}$' then upper(country) else 'GROUP' end
end;

alter table public.pccs_news_articles
  alter column country set default 'GROUP',
  add constraint pccs_news_articles_country_check
  check (country = 'GROUP' or country ~ '^[A-Z]{2}$');

create index if not exists pccs_news_articles_public_idx
  on public.pccs_news_articles (status, published_at desc);
create index if not exists pccs_news_articles_category_idx
  on public.pccs_news_articles (category, published_at desc);
create index if not exists pccs_news_articles_country_idx
  on public.pccs_news_articles (country, published_at desc);
create index if not exists pccs_news_articles_event_date_idx
  on public.pccs_news_articles (event_date desc, published_at desc);

alter table public.pccs_news_articles enable row level security;
grant select on public.pccs_news_articles to anon, authenticated;
grant insert, update, delete on public.pccs_news_articles to authenticated;

drop policy if exists "Public can read published newsroom articles" on public.pccs_news_articles;
create policy "Public can read published newsroom articles" on public.pccs_news_articles
  for select using (status = 'published' and published_at is not null and published_at <= now());

drop policy if exists "Authenticated can manage newsroom articles" on public.pccs_news_articles;
create policy "Authenticated can manage newsroom articles" on public.pccs_news_articles
  for all to authenticated using (true) with check (true);

comment on column public.pccs_news_articles.body_en is
  'Ordered blocks: paragraph, heading, image, or quote.';
comment on column public.pccs_news_articles.body_zh is
  'Ordered blocks: paragraph, heading, image, or quote.';

notify pgrst, 'reload schema';
