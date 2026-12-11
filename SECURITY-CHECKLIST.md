# PCCS Pre-Go-Live Security Checklist

Last updated: 2026-12-11. Verify every item in the Supabase dashboard **before** swapping the Aliyun servers. The repo audit was clean (anon key only, no service-role key or DB password in code), but these items live in the dashboard and can't be seen from the code.

## Supabase dashboard

### a. Row Level Security (RLS) on all `pccs_*` tables
- RLS **enabled** on every `pccs_*` table.
- Public (anon) policies: **SELECT only**, limited to published rows
  - e.g. `pccs_news_articles`: `status = 'published' AND published_at <= now()`
  - e.g. `pccs_career_jobs`: `status = 'published'`
  - e.g. `pccs_investor_documents_shared`, `pccs_group_story`, `pccs_group_leaders`: `published = true`
- Writes (INSERT/UPDATE/DELETE): **authenticated role only**.
- Verify by opening each table → Policies tab in Supabase dashboard.

### b. Auth: disable public signup
- Dashboard → Authentication → Providers → Email → **"Allow new users to sign up" = OFF**.
- Only admins already in the user list should be able to log in.

### c. Storage: `pccs-media` bucket policies
- Public **read**: ON (so `<img>` and PDF links work).
- Public **write/delete**: OFF — authenticated users only.
- Verify under Storage → `pccs-media` → Policies.

### d. Billing cap (if on Supabase Pro)
- Dashboard → Organization → Billing → **set a spend cap** so a runaway loop or scrape can't produce an unlimited bill.
- Free tier has a hard cap already, but Pro does not by default.

## Repo hygiene (already verified; recheck before any deploy)

- `option1/admin/supabase-config.js` contains **only** the anon key and project URL — safe to commit.
- No service-role key, DB password, or private key anywhere in the repo.
  Quick re-check:
  ```bash
  cd /Users/a2021/Desktop/x/pccs-proposal
  grep -riE "service_role|SUPABASE_SERVICE|db.*password|BEGIN (RSA |OPENSSH )?PRIVATE KEY" --exclude-dir=.git .
  # expect: no matches
  ```
- `.gitignore` should cover `.env`, `.env.*`, `*.pem`, `*_rsa`, `id_ed25519*`, local secrets folders.

## Deploy-key hygiene (when prep item B happens)

- SSH deploy keypair generated **locally**, never committed.
- Private key stored only as a GitHub Actions secret (e.g. `ALIYUN_DEPLOY_KEY`).
- Public key goes to `/root/.ssh/authorized_keys` on both Aliyun servers.
- Consider a dedicated unprivileged deploy user on Aliyun instead of `root` once comfortable — not blocking for first deploy.

## Post-swap sanity checks (do these within the first hour after each server swap)

- Browser: full page load on key pages (home EN, home CN, newsroom, careers, investors, group, sustainability).
- `curl -I https://pccsgroup.cn/` returns `200`.
- No `admin/` or `.env` files reachable from the web — `curl -I https://pccsgroup.cn/admin/` should return the admin page only if intended; `.env`/`.git` paths must be 404.
- Browser DevTools → Network: no failed requests to Supabase from public pages (they should read JSON from `/data/` now).
- Admin at `/admin/`: log in, verify a known record loads. Save a trivial edit, confirm Supabase row changed.
