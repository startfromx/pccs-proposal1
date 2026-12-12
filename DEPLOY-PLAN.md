# PCCS China Deploy — Plan

Last updated: 2026-12-11. Future sessions should read this file first.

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

## 7. PCCS IT responses (status of blockers)

Status of the WeChat questions sent to PCCS IT:
1. ✅ Replace entirely, or run alongside at a subdomain first? → **Direct replace approved** (2026-12-12)
2. ⏭ Who at PCCS actively edits the current ThinkPHP site? → Deferred; ask when wiring admin handoff.
3. ✅ Any content needing migration? → **No archive needed.** SOGA confirmed screenshots of current pages are sufficient as record. The 220 MB of `public/uploads/` on `pccsgroup.net` can be dropped after swap.
4. ⏭ Does PCCS IT already hold recent backups? → Deferred; irrelevant since we take fresh `tar` + Aliyun snapshot before swap regardless.
5. ✅ DNS request (`staging.pccsgroup.cn` A record) → Added by PCCS IT (2026-12-12).

Pre-swap action item: **take screenshots of all current `pccsgroup.cn` and `pccsgroup.net` pages** (EN + CN) before swap day as the agreed archival record.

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

## 11. Staging environment (decided 2026-12-12)

To test the new build before any live-server swap, we stand up **one staging URL** rather than editing production.

- **Staging URL:** `https://staging.pccsgroup.cn`
- **Points at:** HK server `47.238.4.142` (same box as `pccsgroup.net`) — nginx server block + folder are separate from the live `pccsgroup.net` serving.
- **Why HK not Hangzhou:** avoids the ICP subdomain-coverage question. One shareable URL is enough for "does the build work" review; mainland performance is validated on prod after swap.
- **Why one subdomain not two:** `pccsgroup.net` DNS is at GoDaddy (needs PCCS IT or a GoDaddy login); `pccsgroup.cn` DNS is at Aliyun. One is enough for a plumbing/preview test.
- **Rejected alternatives:**
  - Subfolder (`pccsgroup.net/new/`) — absolute-path HTML links would break under a base path.
  - Custom port — ugly URL, SSL on custom ports is awkward.
  - SSH tunnel — great for solo preview but can't share with PCCS.

### Prep item D — staging subdomain ✅ DONE 2026-12-12

1. ✅ DNS A record `staging.pccsgroup.cn` → `47.238.4.142` added by PCCS IT in Aliyun Cloud DNS.
2. ✅ Aliyun snapshot of HK server taken as pre-change safety net: `before-staging-setup-2026-12-12` (80 GiB system disk). Delete this snapshot a week after production swap confirms stable.
3. ✅ BT Panel URL discovered via `sudo bt default`; URL `https://47.238.4.142:17358/29da8b4c`, username `dza48qsy`. Password rotated and stored in 1Password.
4. ✅ Site `staging.pccsgroup.cn` added via BT Panel → webroot `/www/wwwroot/staging.pccsgroup.cn/`, PHP version 纯静态 (pure static), no FTP, no DB.
5. ✅ Let's Encrypt SSL cert issued via BT Panel; 强制HTTPS (force HTTPS redirect) enabled.
6. ✅ Placeholder `<h1>Hello staging</h1>` HTML rendering at `https://staging.pccsgroup.cn` with trusted browser padlock.

Next on this folder: deploy real build (from prep item A) via GitHub Actions rsync once that workflow exists.

## 12. Right-now next step

Prep item A — build the Supabase → JSON snapshot GitHub Actions step. Outputs will first rsync to `/www/wwwroot/staging.pccsgroup.cn/` for review, then only hit live `pccsgroup.net` / `pccsgroup.cn` webroots on swap day.

**Do NOT touch live production webroots (`/www/wwwroot/pccsgroup.net/`, `/www/wwwroot/pccsgroup.cn/`) until the swap plan is executed.**
