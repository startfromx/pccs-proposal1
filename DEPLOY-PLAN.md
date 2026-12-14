# PCCS China Deploy — Plan

Last updated: 2026-12-14. **New session? Read §0 (Current status) first, then §11 (Right-now next step).**

## 0. Current status (snapshot 2026-12-14)

**Done:**

- ✅ Staging URL live: `https://staging.pccsgroup.cn` on HK server (Let's Encrypt SSL, serves placeholder HTML).
- ✅ Supabase `pccs_settings` table created (RLS: authenticated read/write only). Holds two rows:
  - `github_dispatch_token` — fine-grained PAT `PCCS-publish-button`, Contents + Actions R/W on `startfromx/pccs-proposal1`, expires 2027-12-12.
  - `last_published_at` — ISO timestamp updated after every successful Publish.
- ✅ Admin UI (`option1/admin/`) polished:
  - `Save to Supabase` → renamed `Save` (primary, black). `Export JSON` demoted to secondary.
  - Global `Publish to website` widget in sidebar on all 5 admin pages (via `admin-publish.js`). Click → `repository_dispatch` → polls Actions API → button cycles `Publishing… → Building… → ✓ Done!`.
- ✅ GitHub Actions workflow (`.github/workflows/deploy-current-design.yml`):
  - Triggers: push to `current-design` / `cleanup/site-structure`, `workflow_dispatch`, `repository_dispatch: publish`.
  - Node 22 + `actions/cache@v4` for `assets/cms/` (key `cms-assets-v2-<ref>`).
  - Runs snapshot scripts in order: FAQ → investor-documents → group → news-articles.
  - Uploads `option1/` to GitHub Pages.
- ✅ Snapshot pipelines complete for 4 tables (all read JSON only on public, zero Supabase SDK calls):
  - `pccs_faq` → `content/home-faq.json` (text only). Public JS: `home-faq.js`.
  - `pccs_investor_documents_shared` → `content/investor-documents.json` + mirror PDFs to `assets/cms/investor-documents/`. Public JS: `investor-documents-remote.js`.
  - `pccs_group_story` + `pccs_group_leaders` → `content/group-content.json` + mirror portraits to `assets/cms/group/leaders/`. Public JS: `group-content.js`.
  - `pccs_news_articles` → `content/news-articles.json` + mirror cover + body images to `assets/cms/newsroom/`. Public JS: `newsroom.js`.
- ✅ 160 investor PDFs migrated from committed `option1/documents/` → Supabase Storage `pccs-media/investor-documents/`. Repo folder deleted. One-time script: `scripts/migrate-investor-pdfs-to-storage.mjs` (needs `SUPABASE_EMAIL` + `SUPABASE_PASSWORD` env vars).
- ✅ Snapshot scripts URL-decode Supabase Storage paths when writing to disk (bug fix: previously files landed as `Annual%20Report%202026.pdf` literally, causing 404).
- ✅ PCCS IT WeChat answers (recorded in §7):
  - Q1 launch approach → direct replace approved.
  - Q3 content migration → no archive needed (SOGA confirmed).
  - DNS record `staging.pccsgroup.cn` → added.

**Not yet done (ordered by Jan 1 target):**

1. **Snapshot `pccs_career_jobs`** (last table). Pattern: same as FAQ (text only). Public JS: `careers-jobs-preview.js`. ~20 min.
2. **Strip unused Supabase SDK + config loads** from public pages (admin keeps them). Optional cleanup.
3. **Prep item B — SSH deploy keypair:** generate locally, private key → GitHub Actions secret `ALIYUN_DEPLOY_KEY`, public key → `/root/.ssh/authorized_keys` on both Aliyun servers.
4. **Prep item C — rsync step in workflow:** push built `option1/` to `staging.pccsgroup.cn` on HK server first for review, then prod webroots on swap day.
5. **Pre-swap polish:** SEO audit + 301 redirect map (see `SEO-CHECKLIST.md`), Supabase dashboard security audit (see `SECURITY-CHECKLIST.md`), take screenshots of current `.cn` / `.net` pages (SOGA archival requirement), Aliyun snapshot of Hangzhou server (we already have one for HK).
6. **The swap:** `pccsgroup.cn` first (mainland), observe 24h, then `pccsgroup.net` (HK). Per §5.

**Branch state:** `main` has everything above merged. No open PRs at time of writing.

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

**A. Supabase → JSON snapshot build step in GitHub Actions** ← current task
Writes JSON per public-read table at build time. Public pages fetch these JSON files instead of calling Supabase. Zero server impact — safe to start now.

Open scope questions (asked owner, awaiting answer):
- Snapshot all 6 public-read tables (recommended), or start with `pccs_news_articles` only?
- Mirror `pccs-media` bucket files into `/assets/cms/` during the snapshot so China can serve images/PDFs locally, or leave media for a later step?

**B. Generate SSH deploy keypair** (local).
Private key → GitHub Actions secret.
Public key → `/root/.ssh/authorized_keys` on both Aliyun servers (later).

**C. GitHub Actions workflow** for dual-server rsync deploy.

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

Snapshot `pccs_career_jobs` — last public-read table still calling Supabase. Pattern mirrors `snapshot-pccs-faq.mjs` (text only, no media). See §0 (Current status) for the full picture.

After careers → Prep B (SSH keys) → Prep C (rsync to Aliyun) → pre-swap polish → the swap.
