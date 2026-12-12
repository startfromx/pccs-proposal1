# PCCS SEO Checklist — preserve search visibility through the swap

Last updated: 2026-12-13.

**Goal:** What Google and Baidu can find on `pccsgroup.cn` and `pccsgroup.net` today, they should still be able to find after the new static site is live. Rankings may dip briefly (2–4 weeks) during a URL overhaul, then recover if the items in this checklist are done.

## Critical-if-missed (do these; the rest is a rising tide)

These three are the "break things" items. Everything else in this checklist helps ranking but doesn't delete your site from the index.

### 1. 🔴 Strip `<meta name="robots" content="noindex, nofollow">` on production builds
- The project's page template (`Website/CLAUDE.md` page shell) currently includes this tag — correct for dev/staging previews, **catastrophic if it ships to prod**.
- **Effect if missed:** Google (and eventually Baidu) delete every page of the new site from their index. Re-adding may take weeks after the tag is removed.
- **Catch command:**
  ```bash
  grep -r "noindex" /www/wwwroot/pccsgroup.cn/ 2>/dev/null
  grep -r "noindex" /www/wwwroot/pccsgroup.net/ 2>/dev/null
  # Expect: zero matches on both after swap.
  ```
- **Automated in build:** the snapshot workflow (Prep A) will strip this tag when building for prod, keep it on staging.

### 2. 🔴 Preserve the hash-named `.txt` verification file
- Current live `pccsgroup.net` has a file at `/www/wwwroot/pccsgroup.net/public/33aac44dc37c8bd91b37f52deac15c2f.txt` — almost certainly a Google Search Console or Baidu Webmaster Tools domain-ownership proof.
- **Effect if missed:** the verified-site badge in whichever service issued it drops. Sitemap submissions may silently fail. Rich snippets disappear.
- **Action:** before swap day, `cat` the file (`sudo cat /www/wwwroot/pccsgroup.net/public/33aac44dc37c8bd91b37f52deac15c2f.txt`), note what it is, keep the exact filename and content in the new site's root (`option1/33aac44dc37c8bd91b37f52deac15c2f.txt`). Commit it to the repo so every build includes it.
- **Also check** for similar files on `pccsgroup.cn` (Hangzhou server). May be present, may not be. Catch command:
  ```bash
  sudo find /www/wwwroot/pccsgroup.cn/ -maxdepth 3 -type f \( -name "*.txt" -o -name "*.html" \) -size -5k -print
  ```

### 3. 🔴 301 redirects for any URL that changes
- Any URL Google/Baidu indexed today that doesn't exist on the new site returns 404 → that URL's ranking is lost.
- **Mitigation:** map every indexed old URL to its new location, write a 301 redirect for each. Google/Baidu transfer the ranking.
- **Action order:**
  1. **Audit current indexed URLs** (list in §Audit below).
  2. **Compare to new-site URLs** → produce a mapping table.
  3. **Write nginx redirects** for every changed URL, place in the site's nginx config (BT Panel → website settings → URL重写).
  4. **Test** every redirect with `curl -I` before swap day.

## Audit — what's indexed today

Do this **once, now**, before anything changes. Save the results.

### Google (for `pccsgroup.net`)
- Visit `https://www.google.com` (needs non-mainland connection).
- Search: `site:pccsgroup.net`
- Save the list of URLs it returns (first ~5 pages of results).
- Also: `site:pccsgroup.cn` on Google (will show far less, but save what's there).

### Baidu (for `pccsgroup.cn`)
- Visit `https://www.baidu.com` (works from anywhere).
- Search: `site:pccsgroup.cn`
- Save the list.
- Also: `site:pccsgroup.net` on Baidu (usually empty — Baidu rarely indexes non-mainland sites).

### Access existing webmaster tools
If PCCS already has:
- **Google Search Console** access for `pccsgroup.net` → log in, export all indexed URLs, check for existing sitemap.
- **Baidu Webmaster Tools** (百度搜索资源平台) access for `pccsgroup.cn` → same.

If PCCS doesn't have these set up, we create them (and this is part of the post-swap work in §Post-swap below).

## URL mapping (fill in during audit)

Build a two-column table. Rough example:

| Old URL (indexed today) | New URL (on the new site) | Action |
|---|---|---|
| `https://pccsgroup.cn/about.html` | `https://pccsgroup.cn/pages/group.html` | 301 redirect |
| `https://pccsgroup.cn/news/123.html` | `https://pccsgroup.cn/pages/our-work.html` or a specific news slug | 301 redirect |
| `https://pccsgroup.net/en/contact.html` | `https://pccsgroup.net/pages/contact.html` (does this exist?) | 301 or create page |
| `https://pccsgroup.net/index.php/en` | `https://pccsgroup.net/index.html` | 301 redirect |

Place file: `SEO-URL-MAPPING.md` at repo root when we do the audit.

## Pre-swap (do before touching production webroots)

- [ ] **Audit + URL mapping** complete (above).
- [ ] **All required 301 redirects written** in nginx config for both servers (BT Panel → website settings → URL重写).
- [ ] **Verification `.txt` file** preserved in the new build.
- [ ] **`noindex, nofollow` tag** confirmed absent from production build output (`grep` on the build artifact).
- [ ] **Sitemap generated** (`option1/sitemap.xml` reflects new URLs).
- [ ] **`robots.txt`** allows search engines to crawl (`User-agent: * / Allow: /`).
- [ ] **Canonical tags** on each page (`<link rel="canonical" href="https://THIS-URL">`). Automated in build.
- [ ] **`hreflang` tags** linking EN ↔ CN counterparts. Automated in build.
- [ ] **`<meta name="keywords">`** on Chinese pages (Baidu reads it; Google ignores). Automated in build; needs a per-page keyword list (we'll generate from page content).
- [ ] **Structured data** (schema.org JSON-LD for Organization on home; Article for news; BreadcrumbList on inner pages). Automated in build template.

## Swap day

- [ ] **Backups confirmed** — Aliyun snapshot + tar of current webroot (see `DEPLOY-PLAN.md`).
- [ ] **Screenshots of current `pccsgroup.cn` and `pccsgroup.net` pages** taken (SOGA's agreed archival requirement).
- [ ] **Smoke-test the new site via `staging.pccsgroup.cn`** — click every nav link, verify no 404s, verify images load, test language switcher, test admin.
- [ ] **Swap `pccsgroup.cn` first** (per the "observe 24h before .net" rule in `DEPLOY-PLAN.md`).
- [ ] **Verify 301 redirects** work after swap: `curl -I` each mapped old URL and confirm `301` status + correct `Location` header.
- [ ] **Confirm new sitemap.xml is reachable:** `curl https://pccsgroup.cn/sitemap.xml` returns the new sitemap.
- [ ] **Confirm hash `.txt` verification file is reachable:** `curl https://pccsgroup.net/<hash>.txt` returns the expected content.

## Post-swap (first week after swap)

- [ ] **Submit new sitemap** in Google Search Console (`pccsgroup.net`).
- [ ] **Submit new sitemap** in Baidu Webmaster Tools (`pccsgroup.cn`).
- [ ] **Request re-crawl** in both tools for the home page and 5 most important inner pages.
- [ ] **Monitor 404 logs** daily for the first week:
  ```bash
  sudo tail -f /www/wwwlogs/pccsgroup.cn.log | grep ' 404 '
  sudo tail -f /www/wwwlogs/pccsgroup.net.log | grep ' 404 '
  ```
  Any 404 with search-engine User-Agent → add a 301 redirect.
- [ ] **Monitor Search Console / Baidu Webmaster** for crawl errors. Address each error.
- [ ] **Re-check `site:pccsgroup.cn` on Baidu** at day 7, 14, 30 — URL count should recover toward the pre-swap count.

## What the build handles automatically (don't worry about these)

The Prep A + C workflow will do these for every build so they can't be forgotten:

- Add `<link rel="canonical" href="https://THIS-URL">` to each page's `<head>`.
- Add `hreflang` tags for EN ↔ CN pairs.
- Add `<meta name="keywords">` (Chinese pages only) from a per-page keyword list.
- Strip `<meta name="robots" content="noindex, nofollow">` in production mode, keep in staging mode.
- Generate `sitemap.xml` from the actual page list.
- Inject schema.org JSON-LD (Organization on home, Article on news, BreadcrumbList on inner pages).

## GEO (AI engine optimization) — low priority, mostly already done

- `llms.txt` exists in the current build. Keep it current.
- Schema.org JSON-LD (from the list above) is what AI engines read.
- Clean, factual, well-cited content is more important than any technical tag.

Not a priority for the swap. Revisit after Baidu/Google indexing settles.

## If rankings drop after swap (recovery)

Dip of 10–30% in traffic for 2–3 weeks is normal. If it's still down at 4 weeks:

1. Check Google Search Console / Baidu Webmaster for crawl errors or manual actions.
2. Re-check that `noindex, nofollow` is truly gone from production pages.
3. Review 404 log for high-traffic old URLs that still 404 — add redirects.
4. Request re-indexing in both tools.
5. If still broken at 6 weeks, flag for deeper investigation.
