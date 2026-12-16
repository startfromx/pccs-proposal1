# Global Footprint → Supabase-backed admin content — Plan

Status: proposal, no code changes yet.
Scope: convert the "Global Footprint" card on `option1/pages/group.html` (EN) and `option1/pages/group-cn.html` (CN) from hard-coded HTML into Supabase-backed content, following the same shape as the existing FAQ / investor-documents / group (story + leaders) / news-articles / career-jobs pipelines.

All file paths are either relative to the repo root or (for site files) relative to `Website/download code/pccs-proposal1-main/option1/` (abbreviated `option1/` below). Snapshot scripts live in `scripts/`.

---

## a. Scope recap — what is on the card today

Six country/region cards. Each card has a number (01–06), a location name, optionally a "role" subtitle (used when the card has no unit sub-labels) or one-or-more "unit" groups (each unit has a label + one-or-more company rows). Company rows contain: logo image, company name, address, zero-or-more detail icons (address / phone / email), and an optional primary link that is either an internal subsidiary page under `../shows/…` or an external site, plus an optional explicit "website" icon link.

### EN — `option1/pages/group.html`

Section markers: `option1/pages/group.html:1424` (`<!-- SECTION 6 -->`) to `option1/pages/group.html:1507`. CSS lives earlier in the same file at `option1/pages/group.html:587–732` and `1103`, `1148`. Card grid begins at `option1/pages/group.html:1449`.

Head copy (hard-coded today):
- Kicker: `Global Footprint` (`group.html:1430`)
- Headline: `Operations across\nsix locations.` (`group.html:1431-1433`)
- Description: `From Batu Pahat to Suzhou, from Phnom Penh to Binh Thuan — one integrated production chain spanning four manufacturing countries and two financial hubs.` (`group.html:1435-1439`)

| # | Country card (modifier) | Line | Units / role | Company (line) | Logo image | Primary link | Website link | Detail icons shown |
|---|---|---|---|---|---|---|---|---|
| 01 | China (`--china`) | `group.html:1451` | Unit `Suzhou · Manufacturing` | PCCS Garments (Suzhou) Ltd. (`1454`) | `../images/group/subsidiaries/sgl-pccs-garments-suzhou-2048.webp` (`--wide`) | internal `../shows/51/18.html` | — | address, phone, email |
| 01 | China | | Unit `Shandong · Manufacturing` | PCCS Garments (Shandong) Ltd. (`1455`) | `…sgl-pccs-garments-shandong-2048.webp` (`--wide`) | internal `../shows/51/17.html` | — | address, phone, email |
| 01 | China | | Unit `Shanghai · Design & development` | Thirty Three (Shanghai) Ltd. (`1456`) | `…thirty-three.png` (`--thirty-three`) | — | external `http://www.thirtythree33.net/` | address, website |
| 02 | Cambodia (`--cambodia`) | `group.html:1459` | Unit `Manufacturing` | Wan He Da Manufacturing Co. Ltd. (`1463`) | `…whd-2048.webp` | internal `../shows/52/19.html` | — | address, phone, email |
| 02 | Cambodia | | Unit `Manufacturing` | Thirty Three Apparels (Cambodia) Co. Ltd. (`1464`) | `…thirty-three.png` (`--thirty-three`) | internal `../shows/52/23.html` | — | address, phone, email |
| 02 | Cambodia | | Unit `Embellishment` | Beauty Silk Screen Ltd. (`1467`) | `…bs-2048.webp` | — | external `https://www.beautysilkscreen.com/` | address, website |
| 02 | Cambodia | | Unit `Embellishment` | Perfect Seamless Garment (Cambodia) Ltd. (`1468`) | `…pg-perfect-seamless-2048.webp` | — | external `https://perfectseamlessgc.com.kh/` | address, website |
| 03 | Vietnam (`--vietnam`) | `group.html:1472` | Role `Manufacturing facilities` (no unit labels) | Binh Thuan – Nha Be Garment Joint Stock Company (`1477`) | `…nhabe-corporation.png` | — | — | none |
| 03 | Vietnam | | | Tuy Phong Garment Factory (`1478`) | `…nhabe-corporation.png` | — | — | none |
| 04 | Malaysia (`--malaysia`) | `group.html:1482` | Unit `HQ & corporate office · Marketing` | PCCS Group Berhad (`1485`) | `…pccs-logo-color-2048.webp` | — | — | none |
| 04 | Malaysia | | Unit `Medical equipment` | La Prima Medtech Sdn. Bhd. (`1486`) | `…la-prima-2048.webp` | — | external `https://www.laprimamedical.com/` | address, website |
| 04 | Malaysia | | Unit `Financing & insurance` | Southern Auto Capital Sdn. Bhd. (`1487`) | `…ezfy-2048.webp` | internal `../shows/58/14.html` | external `https://ezfygroup.com/` | address, phone, email, website |
| 05 | Hong Kong (`--hongkong`) | `group.html:1490` | Role `Financial hub` (no unit labels) | PCCS (Hong Kong) Ltd. (`1494`) | `…hk-2048.webp` | internal `../shows/51/15.html` | — | address, phone, email |
| 06 | Singapore (`--singapore`) | `group.html:1497` | Role `Medical equipment` (no unit labels) | La Prima Medicare Pte. Ltd. (`1501`) | `…la-prima-2048.webp` | — | external `https://www.laprimamedical.com/` | address, website |

**EN total: 6 country cards, 14 company rows, 9 unit labels, 2 "role-only" cards (VN, HK, SG).**

### CN — `option1/pages/group-cn.html`

Section markers: `option1/pages/group-cn.html:1332` to `option1/pages/group-cn.html:1406`. Card grid begins at `option1/pages/group-cn.html:1348`. CSS mirrored earlier at `584–732`, `1001`, `1046`.

Head copy (hard-coded today):
- Kicker: `全球布局` (`group-cn.html:1338`)
- Headline: `业务覆盖马来西亚、\n中国、柬埔寨、越南等地。` (`1339-1341`)
- Description: `从生产基地到区域枢纽，成工业以一体化运营串联设计、制造、金融与交付。` (`1343-1345`)

Company set is identical to EN (same 14 companies, same 6 countries, same order). Differences versus EN:

1. Location names translated: `中国` (1352), `柬埔寨` (1360), `越南` (1373), `马来西亚` (1383), `香港` (1391), `新加坡` (1398).
2. Unit labels translated: `苏州 · 制造`, `山东 · 制造`, `上海 · 设计与开发` (1353–1355); `制造`, `特殊工艺` (1361, 1365); Malaysia uses `总部与企业办公室 · 市场`, `医疗设备`, `融资与保险` (1384–1386).
3. "Role" subtitles translated: `制造设施` (1374), `金融枢纽` (1392), `医疗设备` (1399).
4. Some addresses translated to Chinese (e.g. Suzhou `中国江苏省…` at 1353; HK `香港九龙…` at 1393; Shanghai `中国上海市…` at 1355), others left in English (Cambodia, Vietnam, Malaysia addresses at 1362–1368, 1376–1378, 1384–1386).
5. **Links differ** between EN and CN for the subsidiary detail pages — EN uses `../shows/51/…`, CN uses `../shows/52/…`; EN Cambodia uses `../shows/52/…`, CN uses `../shows/53/…`; EZFY EN uses `../shows/58/14.html`, CN uses `../shows/58/14-cn.html`. External website links (`thirtythree33.net`, `beautysilkscreen.com`, `perfectseamlessgc.com.kh`, `laprimamedical.com`, `ezfygroup.com`) are identical.
6. Detail-icon cluster (the three small svg icons) is absent in the CN markup (it is only rendered in EN). This looks like an oversight; the CN markup is a simpler earlier variant.
7. Company names stay in English in both languages (owner has kept them as legal names).

**CN total: 6 country cards, 14 company rows, 9 unit labels, 3 "role-only" cards.**

Entry counts match EN exactly; the only parallel-structure gap is item 6 (CN lacks the detail-icon cluster).

---

## b. Proposed Supabase schema

**Name:** `pccs_global_footprint` (table-group, two tables), matching the `pccs_*` prefix convention used by every other content table. A single plural noun is already used by `pccs_group_leaders`, `pccs_news_articles`, `pccs_career_jobs`, so `pccs_global_footprint_countries` and `pccs_global_footprint_companies` fit the pattern.

### Two tables, not one

| Entity | Why its own table |
|---|---|
| **Country card** (6 rows) | Owns card-level copy (location name, role subtitle, kicker etc.) and visual modifier class. Rarely edited. |
| **Company row** (14 rows) | Owns most content and all media. Reordering and adding new subsidiaries happens here. |

One flattened table would denormalise country-level copy across 14 rows; saving the kicker/headline once and 6 country cards six times matches the shape of what the admin UI edits.

### i18n strategy comparison

| Existing pipeline | Shape |
|---|---|
| `pccs_faq` | single table + `language` column, one row per language |
| `pccs_group_story`, `pccs_group_leaders` | single table + `language` column, paired rows per language |
| `pccs_career_jobs` | single table, paired `_en` / `_zh` text columns |
| `pccs_news_articles` | single table, paired `_en` / `_zh` text columns + `_en/_zh` jsonb bodies |
| `pccs_investor_documents_shared` | single table, paired `_en` / `_zh` text columns |

**Pick: paired `_en` / `_zh` columns** (news-articles / career-jobs shape). Reasons:

1. The *structure* (which companies belong to which country, sort order, logo image, links) is language-independent. The `pccs_group_leaders` "paired-row-per-language" shape duplicates every structural change; it only won there because the leader *bio* text is substantial. Here the structural fields dominate and the translated fields are mostly short labels — paired columns keep each company as a single editable row.
2. Admin UX parity with Careers / Newsroom, which the owner has already learned.
3. Allows keeping the EN and CN `shows/` link paths (which really do differ) on the same row as sibling fields, avoiding cross-row joins when rendering.

### Columns

```sql
-- Country card: 6 rows, one per country/region card.
create table if not exists public.pccs_global_footprint_countries (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,                -- 'china', 'cambodia', 'vietnam', 'malaysia', 'hongkong', 'singapore'
  modifier_class text not null default '',  -- 'footprint-card--china' etc.; empty = no modifier
  card_number text not null default '',     -- '01' .. '06' (string, preserves leading zero)
  sort_order integer not null default 0,
  location_en text not null default '',     -- 'China'
  location_zh text not null default '',     -- '中国'
  role_en text not null default '',         -- 'Manufacturing facilities' (empty if card uses units)
  role_zh text not null default '',         -- '制造设施'
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Header copy for the section itself: 1 row (singleton), bilingual columns.
-- Modelled on existing section-header rows; alternatively merge into pccs_group_story.
create table if not exists public.pccs_global_footprint_header (
  id uuid primary key default gen_random_uuid(),
  kicker_en text not null default 'Global Footprint',
  kicker_zh text not null default '全球布局',
  headline_en text not null default '',     -- "Operations across\nsix locations."
  headline_zh text not null default '',
  description_en text not null default '',
  description_zh text not null default '',
  published boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Company rows: 14 rows (today). FK on slug for stable admin-side editing.
create table if not exists public.pccs_global_footprint_companies (
  id uuid primary key default gen_random_uuid(),
  country_slug text not null references public.pccs_global_footprint_countries(slug) on update cascade on delete restrict,
  sort_order integer not null default 0,
  unit_label_en text not null default '',   -- 'Suzhou · Manufacturing' (empty if card uses role-only layout)
  unit_label_zh text not null default '',   -- '苏州 · 制造'
  company_name text not null default '',    -- legal name, same in EN & CN today
  address_en text not null default '',
  address_zh text not null default '',      -- may equal address_en if untranslated
  logo_image_url text not null default '',  -- stored as pccs-media URL after upload; mirrored to assets/cms/
  logo_alt text not null default '',        -- derived from company_name if blank
  logo_variant text not null default ''     -- '', 'wide', 'thirty-three' (controls CSS modifier)
    check (logo_variant in ('', 'wide', 'thirty-three')),
  primary_link_en text not null default '', -- '../shows/51/18.html' OR external URL OR ''
  primary_link_zh text not null default '', -- '../shows/52/18.html' etc.; empty = no primary link
  website_url text not null default '',     -- separate "globe" icon link; usually external
  show_detail_address boolean not null default false,
  show_detail_phone boolean not null default false,
  show_detail_email boolean not null default false,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists pccs_global_footprint_companies_order_idx
  on public.pccs_global_footprint_companies (country_slug, sort_order);
```

Trade-off noted: `primary_link_en` / `primary_link_zh` are paired because today's EN and CN `../shows/…` paths diverge. If the owner later unifies them to a single bilingual subsidiary page (as newsroom/article does with `?lang=zh`), one column would do.

`logo_image_url` sits on the row (there is one logo per company). The subsidiary detail icons (address/phone/email) are booleans, matching the existing cluster at `group.html:1454` which gates each `<svg>` icon.

### Seed migration (one-off)

A companion `supabase-pccs-global-footprint-seed.sql` can insert the 14 rows parsed from `option1/pages/group.html` so the first admin login shows the current site state. Mirrors `supabase-pccs-faq-seed.sql`.

---

## c. RLS policy

Same pattern as every other table (public anon read of published rows; authenticated write):

```sql
alter table public.pccs_global_footprint_countries enable row level security;
alter table public.pccs_global_footprint_header    enable row level security;
alter table public.pccs_global_footprint_companies enable row level security;

grant select on
  public.pccs_global_footprint_countries,
  public.pccs_global_footprint_header,
  public.pccs_global_footprint_companies
  to anon, authenticated;
grant insert, update, delete on
  public.pccs_global_footprint_countries,
  public.pccs_global_footprint_header,
  public.pccs_global_footprint_companies
  to authenticated;

drop policy if exists "Public can read published footprint countries" on public.pccs_global_footprint_countries;
create policy "Public can read published footprint countries" on public.pccs_global_footprint_countries
  for select using (published = true);
drop policy if exists "Authenticated can manage footprint countries" on public.pccs_global_footprint_countries;
create policy "Authenticated can manage footprint countries" on public.pccs_global_footprint_countries
  for all to authenticated using (true) with check (true);

-- repeat the two policies pattern for _header and _companies
```

Match the exact wording used in `supabase-pccs-faq.sql:24–52` and `supabase-pccs-newsroom.sql:67–73`. The existing `pccs-media` bucket (declared in `supabase-pccs-group.sql:69–78`) is reused for logo uploads — no new bucket needed.

---

## d. Admin UI — `option1/admin/global-footprint.html` + `option1/admin/global-footprint.js`

### Visual layout (matches `option1/admin/newsroom.html` + `option1/admin/group.html`)

- Reuse `admin.css`, Supabase SDK `<script>`, `supabase-config.js`, `sidebar-counts.js`, `admin-publish.js` exactly as `group.html` loads them at `admin/group.html:31`.
- Auth screen (`#auth-screen`) and shell (`#admin-app`) are a carbon copy of `admin/group.html:11–30`.
- Sidebar: add a new nav entry **Global Footprint** below Our Group, with sub-items (Overview, Countries, Companies). Mirror the `data-group-count` pattern for counts. (`admin/index.html:31–37` shows the existing nav shape — apply the same across every admin page since the sidebar is duplicated per page.)
- Topbar / header / toolbar: mirror `admin/group.html:22–25`. Language tabs (EN / 中文) only control which `_en` / `_zh` fields are surfaced in the form.
- Three editing tabs (as `admin/group.html:25` does with Story / Leadership):
  1. **Header** — single-record editor for `pccs_global_footprint_header`: kicker (en/zh), headline (en/zh), description (en/zh).
  2. **Countries** — 6 rows: slug (readonly after creation), card_number, sort_order, modifier_class (dropdown from known values), location_en, location_zh, role_en, role_zh.
  3. **Companies** — repeated row editor (one row per DB row), ordered first by country then `sort_order`. Each repeated row contains:
     - country selector (dropdown of the 6 country slugs)
     - sort_order
     - unit_label_en / unit_label_zh (text)
     - company_name (text)
     - address_en / address_zh (textarea)
     - logo image uploader (same `uploadWebp` flow as `admin/group.js:98` — upload to `pccs-media` bucket, store returned public URL in `logo_image_url`)
     - logo_variant (select: `(default)` / `wide` / `thirty-three`)
     - logo_alt (text, prefilled from company_name)
     - primary_link_en / primary_link_zh (text)
     - website_url (text)
     - three checkboxes for address / phone / email detail icons
     - remove-row button
  - Reorder via drag handles or integer `sort_order` fields (newsroom.js and group.js both just use numeric fields today, so match that for v1).

### Admin JS behaviour (`admin/global-footprint.js`)

- Load pattern copies `admin/group.js:24–38`: query all three tables in parallel on sign-in, populate state, render.
- Save: upsert header singleton, upsert countries (on conflict slug), delete-then-insert companies (newsroom-style bulk replace — simpler than diffing). Mirror `admin/group.js:97`.
- Image upload: reuse `uploadWebp(file, 'subsidiary-<slug>')`; path `global-footprint/<slug>/<timestamp>.webp` in `pccs-media`.
- Login flow, auth-state restore, status messages: copy verbatim from `admin/group.js:100–140`.
- Expose counts for sidebar: `sidebar-counts.js` adds a parallel `client.from('pccs_global_footprint_companies').select('id', { count: 'exact', head: true }).eq('published', true)` and writes to a new `[data-global-footprint-total]` node (edit required — flag as a change to `sidebar-counts.js`).

### Admin dashboard edits

- Every `option1/admin/*.html` has the sidebar duplicated. Each page needs the new Global Footprint nav entry added. This is 5–6 tiny HTML edits (index, group, newsroom, careers, investors, github), done by hand or by a find-replace of the sidebar block.

---

## e. Snapshot script — `scripts/snapshot-pccs-global-footprint.mjs`

Copy `scripts/snapshot-pccs-group.mjs` wholesale and rewire the queries. That file is the right starting shape because it (i) fetches two tables in parallel, (ii) mirrors image URLs out of `pccs-media` storage into `option1/assets/cms/`, and (iii) refuses to overwrite JSON when both tables return 0 rows.

### Behaviour

1. Query three tables in parallel:
   - `pccs_global_footprint_header` where `published = true` (expect 1 row).
   - `pccs_global_footprint_countries` where `published = true` order by `sort_order`.
   - `pccs_global_footprint_companies` where `published = true` order by `country_slug`, `sort_order`.
2. For each company row, run `mirrorFile(row.logo_image_url)` (same helper as `snapshot-pccs-news-articles.mjs:25–58`). Logos that live outside Supabase storage (`../images/group/subsidiaries/*`) are left untouched — the helper already handles this via the `STORAGE_PREFIX` check.
3. Assemble output structure:
   ```json
   {
     "header": { "kicker_en":"…","kicker_zh":"…","headline_en":"…","headline_zh":"…","description_en":"…","description_zh":"…" },
     "countries": [ { "slug":"china", "card_number":"01", "location_en":"China", "location_zh":"中国", "role_en":"", "role_zh":"", "modifier_class":"footprint-card--china", "sort_order":1 }, … ],
     "companies": [ { "country_slug":"china", "sort_order":1, "unit_label_en":"Suzhou · Manufacturing", … , "logo_image_url":"../assets/cms/global-footprint/china/…webp" }, … ]
   }
   ```
4. Write to `option1/content/global-footprint.json` with `writeFile(…, JSON.stringify(out, null, 2) + '\n')`, matching the exact formatting of `option1/content/career-jobs.json`.
5. Refuse to overwrite if `countries.length === 0` AND `companies.length === 0`, logging "refusing to overwrite JSON" (copy wording from `snapshot-pccs-group.mjs:75`).
6. Log line counts: downloaded / cached / kept external / failed.

### Assets mirrored to `option1/assets/cms/`

`logo_image_url` values uploaded through the admin UI go to Supabase storage path `pccs-media/global-footprint/<slug>/<timestamp>.webp`. The snapshot mirrors each one to `option1/assets/cms/global-footprint/<slug>/<timestamp>.webp` and rewrites the URL in the JSON to `../assets/cms/global-footprint/<slug>/<timestamp>.webp` so the public HTML page can load it at a stable relative path.

Logos that remain in the current repo path `../images/group/subsidiaries/*` are left as-is (the mirrorFile helper passes them through unchanged because they don't match `STORAGE_PREFIX`).

---

## f. Public JS — `option1/assets/js/global-footprint.js`

Model on `option1/assets/js/investor-documents-remote.js` (small file, zero Supabase SDK, loads JSON only) with a sprinkle of the `group-content.js` lang detection:

```js
(function () {
  'use strict';
  const root = document.querySelector('.footprint-grid');
  if (!root) return;
  const source = new URL('../../content/global-footprint.json', document.currentScript.src).href;
  const language = document.documentElement.lang === 'zh-CN' ? 'zh' : 'en';
  fetch(source).then(r => r.json()).then(data => render(root, data, language));
  function render(root, data, language) { /* clear existing children, rebuild from JSON */ }
})();
```

Render logic:
- Reset `.footprint-grid` children.
- Build one `<div class="footprint-card footprint-card--<slug>">…</div>` per country, preserving the number, location, role-or-units, nested logos, and detail icons. Fill text with `_en` or `_zh` depending on `language`.
- Fall back to the other language string if the active one is empty (matching how `investor-documents-remote.js:32` guards each field).
- Also rewrite the `.footprint-kicker`, `.footprint-h2`, `.footprint-desc` text from `data.header` so the section header is editable too.
- Zero SDK imports; zero network calls other than the JSON fetch.

Attach the script to both pages:
- `option1/pages/group.html` — insert `<script src="../assets/js/global-footprint.js?v=…"></script>` next to the existing `group-content.js` include (today at `group.html:1696`).
- `option1/pages/group-cn.html` — same, next to its mirroring `group-content.js` include.

The hard-coded HTML cards stay in the page as a no-JS fallback / SEO payload — the script replaces them at runtime (same approach `group-content.js` uses for leadership tiles). If the owner wants to strip them, that is a separate decision (see Open Questions §4).

---

## g. Deploy workflow — `.github/workflows/deploy-current-design.yml`

Add one step in the existing snapshot block (after the news-articles step, before the career-jobs step is fine — ordering is not functional):

```yaml
      - name: Snapshot pccs_global_footprint from Supabase (+ mirror subsidiary logos)
        run: node scripts/snapshot-pccs-global-footprint.mjs
```

Slot at `deploy-current-design.yml:56` (between the newsroom and career-jobs steps). The existing cache block at lines 37–43 (`actions/cache@v4` keyed `cms-assets-v2-*`) already covers the new logo files because they land in the same `option1/assets/cms/` tree.

No new secrets needed — the script reuses the anon URL and key already embedded in the other `snapshot-pccs-*.mjs` files.

---

## h. Order of operations

Proposed sequence; items marked ⚠ have ordering dependencies.

1. **Create tables** (`supabase-pccs-global-footprint.sql`): run in Supabase Dashboard SQL Editor. ⚠ Must land before step 2.
2. **Enable RLS + policies**: included in the same SQL file. Finish before step 3 to prove public anon read works with an empty table (expect `[]`).
3. **Seed with current site content** (`supabase-pccs-global-footprint-seed.sql`): parse today's HTML into 1 header row + 6 country rows + 14 company rows. Run once. Logos: either leave `logo_image_url` pointing at the existing in-repo `../images/group/subsidiaries/*` (zero mirroring cost), or re-upload each file into the `pccs-media` bucket. See Open Questions §3.
4. **Snapshot script** (`scripts/snapshot-pccs-global-footprint.mjs`) + `scripts/package.json` dependency check (already has `@supabase/supabase-js`). Run locally against the seeded table to produce `option1/content/global-footprint.json`. ⚠ Must land before step 6.
5. **Admin UI** (`option1/admin/global-footprint.html` + `.js` + sidebar edits across other admin pages + `sidebar-counts.js` addition). Can be built in parallel with steps 4–7 since it only reads/writes Supabase.
6. **Public JS** (`option1/assets/js/global-footprint.js`) + script tag in both group HTML pages. ⚠ Needs the JSON file from step 4.
7. **Deploy workflow** step added to `.github/workflows/deploy-current-design.yml`.
8. **Verify end-to-end**: edit a company in the admin UI → push → CI runs snapshot → JSON changes → site renders new value. QA desktop/tablet/mobile. Reduced-motion still fine (JS does not touch animations).

**Flag:** I would do step 4 (snapshot script + local run) *before* step 5 (admin UI), swapping the "naïve" order where admin comes first. Reason: the snapshot script is the shortest path to prove the schema and JSON contract; fixing a schema mistake is cheaper when there is no admin UI pointing at it yet. The owner's existing pipelines were built admin-first, which is fine, but there is no hard dependency either way — step 5 only needs step 1.

---

## i. Open Questions for the owner

1. **Single table vs. two tables?** Proposal is `countries` + `companies` (+ singleton `header`). If the owner would rather match `pccs_group_story` + `pccs_group_leaders` and flatten `header` into `countries` (e.g. a `kicker_*`, `headline_*` default row), say so. Three tables is slightly more plumbing in the admin UI but cleaner conceptually.
2. **Primary-link paths that differ EN vs CN** — the `../shows/51/*` vs `../shows/52/*` split in the two pages suggests EN and CN subsidiary details live at separate URLs today. Confirm that paired `primary_link_en` / `primary_link_zh` columns are the right representation, versus a future unification where one link serves both via `?lang=`. (I kept paired columns because that matches current reality.)
3. **Seed logos** — leave at the existing `../images/group/subsidiaries/*` paths (no uploads needed, no CMS mirroring) or re-upload all 11 logos into Supabase storage (`pccs-media/global-footprint/...`) so admin edits can replace them? The first is zero-cost today but the admin UI's "Replace logo" button would then overwrite an in-repo file reference with a CMS URL — mixed modes. Probably cleanest to seed with in-repo paths and let future edits migrate individual logos to CMS paths on first upload.
4. **Remove hard-coded fallback?** My proposal keeps the current HTML cards in `group.html` + `group-cn.html` as the pre-hydration / SEO payload and has JS replace them. The alternative is to delete the static card markup and let JS build it from scratch. Preference?

Additional smaller points worth confirming:
- Whether to also move the section header (kicker / headline / description) into Supabase (proposal: yes, via the singleton `_header` table). Dropping this keeps the schema simpler but means two more places to edit the page copy.
- Whether `company_name` needs a separate Chinese variant. The CN markup today keeps every legal name in English; proposal is a single `company_name` column.
- Whether the CN page should regain the detail-icon cluster (address/phone/email small svgs) that the EN page has (today missing in CN markup, lines 1353–1393). Trivial to add via the new JS renderer.

---

## Verification — files read, commands run

### Files read
- `option1/pages/group.html` (section 6 + CSS rules) — lines 587–732, 1424–1507, 1593–1698.
- `option1/pages/group-cn.html` (section 6 + CSS rules) — lines 584–711, 1332–1406.
- `scripts/snapshot-pccs-career-jobs.mjs` (full 49 lines).
- `scripts/snapshot-pccs-faq.mjs` (full 44 lines).
- `scripts/snapshot-pccs-group.mjs` (full 100 lines).
- `scripts/snapshot-pccs-investor-documents.mjs` (full 93 lines).
- `scripts/snapshot-pccs-news-articles.mjs` (full 106 lines).
- `option1/content/supabase-pccs-faq.sql` (full 67 lines).
- `option1/content/supabase-pccs-newsroom.sql` (full 80 lines).
- `option1/content/supabase-pccs-careers.sql` (full 41 lines).
- `option1/content/supabase-pccs-group.sql` (full 78 lines).
- `option1/admin/group.html` (full 32 lines).
- `option1/admin/group.js` (full 141 lines).
- `option1/admin/index.html` (sidebar block, lines 1–50).
- `option1/admin/sidebar-counts.js` (full 33 lines).
- `option1/admin/newsroom.js` (header + helpers, lines 1–80).
- `option1/assets/js/investor-documents-remote.js` (full 49 lines).
- `option1/assets/js/group-content.js` (head + render block, lines 1–40).
- `.github/workflows/deploy-current-design.yml` (full 94 lines).
- `scripts/wire_footprint_cards.py` (header comment only, to understand previous footprint tooling).

### Commands run (for scoping)
- `ls` of `option1/`, `option1/admin/`, `option1/content/`, `option1/assets/js/`, `option1/pages/`, `option1/shows/`, `option1/images/group/subsidiaries/`, `scripts/`, `.github/workflows/`.
- `grep -n "footprint-grid\|footprint-card\|SECTION 6\|SECTION 7"` on both group pages to find section boundaries.
- `awk 'NR>=X && NR<=Y' | grep -oE 'footprint-company-name">[^<]+'` on both pages to extract and cross-check the 14 company names.
- `wc -l` across scripts + admin + content files to size the existing pipelines.

### Entry counts (final)
- EN `option1/pages/group.html`: **6 country cards, 14 company rows, 9 unit labels, 3 role-only cards (VN role, HK role, SG role).**
- CN `option1/pages/group-cn.html`: **6 country cards, 14 company rows, 9 unit labels, 3 role-only cards.**
- Companies with both an internal subsidiary link and an external website: **1** (Southern Auto Capital / EZFY).
- Companies with only an external website: **5** (Thirty Three Shanghai, Beauty Silk Screen, Perfect Seamless, La Prima Medtech, La Prima Medicare).
- Companies with only an internal subsidiary link: **6** (Suzhou, Shandong, WHD, Thirty Three Cambodia, HK, EZFY-internal).
- Companies with no link at all: **3** (Binh Thuan–Nha Be, Tuy Phong, PCCS Group Berhad).

No changes have been made to any SQL table, any site file, or any workflow. This document is the only new file in the worktree.
