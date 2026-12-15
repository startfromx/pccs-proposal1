# PCCS China Deploy — Plan

Last updated: 2026-12-15. **New session? Read §0 (Current status) first, then §11 (Right-now next step).**

## 0. Current status (snapshot 2026-12-15)

**Done:**

- ✅ **Staging serves the real site:** `https://staging.pccsgroup.cn` on HK Aliyun now shows the live PCCS site (not a placeholder). Rsynced automatically on every Publish.
- ✅ Supabase `pccs_settings` table created (RLS: authenticated read/write only). Holds two rows:
  - `github_dispatch_token` — fine-grained PAT `PCCS-publish-button`, Contents + Actions R/W on `startfromx/pccs-proposal1`, expires 2027-12-12.
  - `last_published_at` — ISO timestamp updated after every successful Publish.
- ✅ Admin UI (`option1/admin/`) polished:
  - `Save to Supabase` → renamed `Save` (primary, black). `Export JSON` demoted to secondary.
  - Global `Publish to website` widget in sidebar on all 5 admin pages (via `admin-publish.js`). Click → `repository_dispatch` → polls Actions API → button cycles `Publishing… → Building… → ✓ Done!`.
- ✅ GitHub Actions workflow (`.github/workflows/deploy-current-design.yml`):
  - Triggers: push to `current-design` / `cleanup/site-structure`, `workflow_dispatch`, `repository_dispatch: publish`.
  - Node 22 + `actions/cache@v4` for `assets/cms/` (key `cms-assets-v2-<ref>`).
  - Runs snapshot scripts in order: FAQ → investor-documents → group → news-articles → **career-jobs**.
  - Uploads `option1/` to GitHub Pages.
  - **Rsync step pushes built site to `staging.pccsgroup.cn` on HK** (added 2026-12-15, Prep C).
- ✅ **Snapshot pipelines complete for ALL 5 public-read tables** (all read JSON only on public, zero Supabase SDK calls):
  - `pccs_faq` → `content/home-faq.json` (text only). Public JS: `home-faq.js`.
  - `pccs_investor_documents_shared` → `content/investor-documents.json` + mirror PDFs to `assets/cms/investor-documents/`. Public JS: `investor-documents-remote.js`.
  - `pccs_group_story` + `pccs_group_leaders` → `content/group-content.json` + mirror portraits to `assets/cms/group/leaders/`. Public JS: `group-content.js`.
  - `pccs_news_articles` → `content/news-articles.json` + mirror cover + body images to `assets/cms/newsroom/`. Public JS: `newsroom.js`.
  - **`pccs_career_jobs` → `content/career-jobs.json` (text only). Public JS: `careers-jobs-preview.js`.** (added 2026-12-15)
- ✅ **Supabase SDK + config stripped from 13 public pages** (index.html + 12 pages). jsdelivr + supabase-config.js `<script>` tags removed. Admin `/admin/*.html` untouched. (added 2026-12-15)
- ✅ 160 investor PDFs migrated from committed `option1/documents/` → Supabase Storage `pccs-media/investor-documents/`. Repo folder deleted. One-time script: `scripts/migrate-investor-pdfs-to-storage.mjs` (needs `SUPABASE_EMAIL` + `SUPABASE_PASSWORD` env vars).
- ✅ Snapshot scripts URL-decode Supabase Storage paths when writing to disk (bug fix: previously files landed as `Annual%20Report%202026.pdf` literally, causing 404).
- ✅ **Prep B — SSH deploy keypair complete** (2026-12-15):
  - Keypair: `~/.ssh/pccs_aliyun_deploy` (private) + `.pub` (public), ed25519.
  - Private key in GitHub Secrets as `ALIYUN_DEPLOY_KEY` on `startfromx/pccs-proposal1`.
  - Public key installed on both Aliyun servers at `/root/.ssh/authorized_keys` (appended, existing keys preserved).
  - SSH verified: `ssh -i ~/.ssh/pccs_aliyun_deploy root@47.238.4.142` (HK) and `root@121.40.51.225` (Hangzhou) both land as root.
- ✅ **Prep C — rsync to staging complete** (2026-12-15):
  - Workflow step `Rsync to staging.pccsgroup.cn (HK)` added after `Upload option1 website`.
  - Target: `/www/wwwroot/staging.pccsgroup.cn/` on HK.
  - `--exclude='.well-known/'` (Let's Encrypt), `--exclude='.user.ini'`, `--exclude='.htaccess'` (BT Panel defaults). NO `--delete` on first iteration.
  - Verified end-to-end: Publish click → 1 min later staging.pccsgroup.cn shows the updated site.
- ✅ PCCS IT WeChat answers (recorded in §7):
  - Q1 launch approach → direct replace approved.
  - Q3 content migration → no archive needed (SOGA confirmed).
  - DNS record `staging.pccsgroup.cn` → added.

**Not yet done (ordered by Jan 1 target):**

1. **Pre-swap polish:**
   - SEO audit + 301 redirect map (see `SEO-CHECKLIST.md`).
   - Supabase dashboard security audit (see `SECURITY-CHECKLIST.md`).
   - Take screenshots of current `.cn` / `.net` pages (SOGA archival requirement).
   - Aliyun snapshot of Hangzhou server (we already have one for HK).
   - **Replace Google Fonts with self-hosted fonts** (see §12).
   - Optional: hide `/admin/` on `staging.pccsgroup.cn` (nginx rule or `rsync --exclude='admin/'`).
   - Optional: get a mainland-China tester to confirm `staging.pccsgroup.cn` loads cleanly.
2. **The swap:** `pccsgroup.cn` first (mainland), observe 24h, then `pccsgroup.net` (HK). Per §5. Needs prod rsync target added to workflow (or run rsync manually from the Mac for the swap).

**Target LIVE date:** Dec 19–22 (realistic), Dec 26–29 (with slippage). Comfortably before Jan 1.

**Branch state:** `main` has all of the above merged. No open code PRs at time of writing. This `DEPLOY-PLAN.md` update is on `docs/status-after-prep-bc`.

## 1. Project context

- Project root: `/Users/a2021/Desktop/x/pccs-proposal`
- Read first: `CLAUDE.md`, `Website/CLAUDE.md`, `Website/AGENTS.md`
- Working site: `Website/download code/pccs-proposal1-main/option1/`
- Current branch: `client-feedback/2026-11-21` (content edits for PCCS feedback round)

## 2. Stack

- Static HTML/CSS/JS bilingual site (EN/CN)
- Supabase (hosted, Singapore/US) = CMS backend
  - URL: `https://dgorcusvenmgbfbglaff.supabase.co`
  - Config file: `option1/admin/supabase-config.js` (anon key only — safe to commit)
  - Public-read tables (what the snapshot step must dump):
    - `pccs_faq` — home-faq.js
    - `pccs_news_articles` — newsroom.js
    - `pccs_career_jobs` — careers-jobs-preview.js
    - `pccs_investor_documents_shared` — investor-documents-remote.js
    - `pccs_group_story` + `pccs_group_leaders` — group-content.js (per-language)
  - Storage bucket: `pccs-media` (leader photos, news images, investor PDFs) — China also can't reach these URLs
  - SQL seeds in `option1/content/`
- Custom admin CMS at `option1/admin/` — calls Supabase directly (newsroom.js, careers.js, group.js, investors.js, admin.js)
- GitHub Actions: `.github/workflows/deploy-current-design.yml` deploys `current-design` and `cleanup/site-structure` branches to GitHub Pages

## 3. Decided architecture (2026-12-11)

- Keep hosted Supabase for admin CMS.
- Deploy ONLY static files (HTML/CSS/JS/JSON) to Aliyun via nginx.
- No PHP, no DB, no backend runtime on Aliyun.
- Public pages read from static JSON snapshots (build-time dump of Supabase).
- Admin at `/admin/` continues to call hosted Supabase directly (admin users are inside PCCS and can live with Supabase latency; not a China-blocked concern for them).

## 4. Servers

Both Aliyun SAS + BT Panel + nginx. Login via Aliyun Workbench as `admin` (one-click, sudo-capable).

| Domain | Instance | IP | Webroot |
|---|---|---|---|
| pccsgroup.cn | CentOS-abbh | 121.40.51.225 | /www/wwwroot/pccsgroup.cn/ |
| pccsgroup.net | CentOS-nldi | 47.238.4.142 | /www/wwwroot/pccsgroup.net/ |

Both currently run old ThinkPHP sites that will be replaced.

## 5. 6-step swap procedure (per server)

1. **BACKUP**
   ```
   tar /www/wwwroot/pccsgroup.cn/ → /www/backup/pccsgroup.cn-YYYY-MM-DD.tar.gz
   ```
   Also download a copy to the Mac.

2. **Upload new static site** → `/www/wwwroot/pccsgroup.cn-new/`

3. **Test the new folder in parallel** (curl / temp URL / SSH tunnel)

4. **THE SWAP** (seconds of downtime)
   ```
   mv /www/wwwroot/pccsgroup.cn      /www/wwwroot/pccsgroup.cn-old
   mv /www/wwwroot/pccsgroup.cn-new  /www/wwwroot/pccsgroup.cn
   # Update nginx to remove PHP handling
   nginx -s reload
   ```

5. **Verify** (browser + curl)

6. **Rollback if needed** (~10 seconds)
   Reverse the two `mv` commands, reload nginx.

Order: pccsgroup.cn first, observe 24 hours, then pccsgroup.net.

## 6. Prep work (do BEFORE touching servers)

**A. ✅ DONE** — Supabase → JSON snapshot build step in GitHub Actions. All 5 public-read tables snapshot on every Publish; public pages fetch static JSON.

**B. ✅ DONE** (2026-12-15) — SSH deploy keypair:
- Private key: GitHub Secret `ALIYUN_DEPLOY_KEY` on `startfromx/pccs-proposal1`.
- Public key: appended to `/root/.ssh/authorized_keys` on both HK (47.238.4.142) and Hangzhou (121.40.51.225).
- Local copy also kept at `~/.ssh/pccs_aliyun_deploy` on owner's Mac.

**C. ✅ DONE for staging** (2026-12-15) — GitHub Actions workflow rsync step pushes to `staging.pccsgroup.cn` on HK. Prod webroots (`pccsgroup.cn` on Hangzhou, `pccsgroup.net` on HK) still need their own rsync step OR a manual rsync on swap day — decide during swap planning.

## 7. Blockers

Waiting on PCCS IT (4 WeChat questions sent):
1. Replace entirely, or run alongside at a subdomain first? (preference: replace)
2. Who at PCCS actively edits the current ThinkPHP site?
3. Any content needing migration (news, team, PDFs)?
4. Does IT already have a recent backup?

## 8. Security

See `SECURITY-CHECKLIST.md` for the pre-go-live Supabase dashboard audit. Repo-level audit was clean (anon key only; no service-role key or password in code). Dashboard-only items (RLS, signup toggle, bucket policies, billing cap) still need human verification.

## 9. User background

Frontend dev handing off to PCCS. Comfortable with HTML/CSS/JS/git. New to server ops, SSH, nginx. When explaining backend/ops topics, go slowly, one command at a time, with risk context.

## 10. Intentions and fears on Aliyun (standing guidance — respect these)

### Intentions
- Low-risk and reversible. A ~10-second rollback is non-negotiable — that's why the plan uses `mv folder` swaps and keeps the old ThinkPHP site as `pccsgroup.cn-old/`.
- Do `pccsgroup.cn` **first**, observe for 24 hours, then `pccsgroup.net` the next day. No "flip both at once."
- Marketing must **never** touch Aliyun, SSH, or nginx. Their only interaction is clicking "Publish" in the Supabase admin.
- Long-term, PCCS IT (not the owner) owns the Aliyun servers after handoff. Design for that: nothing fancy, no exotic tooling, no container stacks. Plain nginx + static files + a GitHub Actions rsync is the ceiling of complexity.

### Fears (be careful with these)
- Owner is new to Linux / SSH / nginx. Walk them through server commands **one at a time**. Before any destructive or state-changing command (`rm`, `mv`, `systemctl`, `nginx reload`, `chmod`, `chown`), say (a) what it does, (b) what the rollback is, (c) whether it's reversible. If any of those three are unclear, stop and ask.
- Never paste a private SSH key, service_role key, or DB password into chat or commit them. If owner needs to generate one, give the exact command to run locally and tell them where to store it (GitHub Secrets, 1Password, etc.).
- Supabase billing surprises (storage abuse, egress). The pre-go-live billing-cap item in `SECURITY-CHECKLIST.md` matters.
- Great Firewall / China-specific weirdness: Google Fonts, Supabase Singapore latency, any CDN that may be blocked in mainland. Flag these **before** deploy, not after.
- Locking out of the Aliyun servers. Before changing `sshd_config`, `/root/.ssh/authorized_keys`, or firewall rules, confirm Aliyun Workbench one-click login (admin user, sudo-capable) is still available as a fallback.
- "Works on my machine." Test from a China-based checker (or at least a non-Singapore region) before declaring success.

### Owner's safety rule
If you're about to suggest a command that touches a **live Aliyun server**, state:
(a) what it does, (b) what the rollback is, (c) whether it's reversible.
If any of those three are unclear, stop and ask.

## 11. Right-now next step

**Pre-swap polish.** Prep A/B/C are all done; `staging.pccsgroup.cn` serves the real site via auto-rsync on every Publish. See §0 "Not yet done" item 1 for the polish checklist; §12 for the Google Fonts self-host task (biggest item, ~3h).

After polish → the swap (§5): `pccsgroup.cn` first (mainland), observe 24h, then `pccsgroup.net` (HK).

## 12. Google Fonts → self-host (pre-swap polish item, 2026-12-14)

**Problem:** `fonts.googleapis.com` and `fonts.gstatic.com` are blocked in mainland China. Pages hang on timeout, then fall back to system fonts — not broken, but slow and ugly.

**Scope (grep-verified 2026-12-14):** 19 HTML files link to `fonts.googleapis.com` — public pages, admin pages, `index.html`. Two families:
- **Inter** — weights used: 300, 400, 500, 600, 700, 800 (not all pages use 800).
- **Noto Sans SC** — weights used: 300, 400, 500, 600, 700.

**Decision owed from owner:** self-host (owner's preference TBD; Fable recommended self-host for zero third-party dependency long-term). Two options were offered:
- A. Swap to a China mirror (`fonts.font.im` etc.) — ~1 hour, keeps Google's subsetting, depends on mirror's uptime.
- B. Self-host via Fontsource (or equivalent pre-subsetted files) — ~2–3 hours, adds ~1–2 MB to repo, zero third-party dependency.

**Implementation shape (option B):**
1. Add `assets/fonts/` with pre-subsetted woff2 files (Fontsource `@fontsource/inter` and `@fontsource/noto-sans-sc` ship them ready to copy).
2. Add `assets/css/fonts.css` with `@font-face` rules using `unicode-range` so Noto Sans SC subsets lazy-load per page (same mechanism Google uses).
3. In all 19 HTML files, replace the Google Fonts `<link>` tags with ONE `<link rel="stylesheet" href="<path>/assets/css/fonts.css">`.

**Verify after:** DevTools Network tab on any public page → filter `googleapis` → list empty. Check at least one CJK page (`/pages/careers-cn.html`) to confirm Chinese characters still render.
