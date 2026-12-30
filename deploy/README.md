# Deploy scripts

How changes get from staging to production.

## The mental model

```
PCCS admin edit → Publish → GH Actions → HK staging folder (source of truth)
                                              │
                                              │  promote-to-prod.sh
                                              │
                            ┌─────────────────┴─────────────────┐
                            ▼                                   ▼
             HK: /www/wwwroot/pccsgroup.net/      HZ: /www/wwwroot/pccsgroup.cn/
```

1. PCCS marketing edits via `/admin/` on staging (or on the eventual admin URL)
2. They click **Publish** — this triggers GitHub Actions, which rsyncs to the HK staging folder
3. They (or you) verify staging looks right
4. You run **`promote-to-prod.sh`** on the HK box — it fans staging out to both prod folders with automatic backups

## Files in this folder

### `promote-to-prod.sh`

A script that lives on the HK Aliyun box. It takes whatever's currently in `/www/wwwroot/staging.pccsgroup.cn/` and pushes it to both production webroots:
- Local copy to `/www/wwwroot/pccsgroup.net/` (same HK box)
- Remote rsync to `/www/wwwroot/pccsgroup.cn/` on the Hangzhou box (121.40.51.225)

Before each sync it creates a timestamped backup of the current prod folder so you can roll back with one `mv`.

**Important defaults:**
- Excludes `admin/` — admin pages stay on staging only (prod should not expose the CMS to the public)
- Excludes `scripts/` — SQL migrations are not needed on prod webroots
- Excludes `.well-known/` and `.htaccess` and `.user.ini` — server-specific files not owned by staging

**Usage:**
```
ssh -i ~/.ssh/pccs_aliyun_deploy root@47.238.4.142
sudo bash /root/promote-to-prod.sh
```

Or via Aliyun Workbench terminal — no SSH key needed, log in as `admin` then `sudo bash /root/promote-to-prod.sh`.

The script prompts for `yes` before touching anything.

## One-time setup (before first run)

### A. Install SSH key for HK → Hangzhou communication

The script needs HK to be able to rsync to Hangzhou. We already have the deploy keypair (`~/.ssh/pccs_aliyun_deploy` on the owner's Mac) with its public half installed on both boxes. The HK box also needs the PRIVATE half so it can initiate SSH to Hangzhou.

From the owner's Mac:
```
scp -i ~/.ssh/pccs_aliyun_deploy ~/.ssh/pccs_aliyun_deploy root@47.238.4.142:/root/.ssh/pccs_aliyun_deploy
ssh -i ~/.ssh/pccs_aliyun_deploy root@47.238.4.142 "chmod 600 /root/.ssh/pccs_aliyun_deploy"
```

Test from HK:
```
ssh -i ~/.ssh/pccs_aliyun_deploy root@47.238.4.142
ssh -i /root/.ssh/pccs_aliyun_deploy root@121.40.51.225 "echo hello from HZ"
```
Should print `hello from HZ` and drop you back to HK's prompt.

### B. Install the script on HK box

From the owner's Mac:
```
scp -i ~/.ssh/pccs_aliyun_deploy deploy/promote-to-prod.sh root@47.238.4.142:/root/promote-to-prod.sh
ssh -i ~/.ssh/pccs_aliyun_deploy root@47.238.4.142 "chmod +x /root/promote-to-prod.sh"
```

Or via BT Panel file manager — upload the file into `/root/` then right-click → Permissions → set executable.

### C. Smoke test (safe)

Before first use, run the script with `--dry-run` equivalent:
```
ssh -i ~/.ssh/pccs_aliyun_deploy root@47.238.4.142
sudo bash /root/promote-to-prod.sh
```
When it prompts for `yes`, **type `no`**. The script aborts without touching anything. This confirms the pre-flight checks (staging exists, index.html exists, SSH key found) all pass.

## Rolling back

Every run creates two backups:
- HK: `/www/wwwroot/pccsgroup.net.bak-YYYY-MM-DD/`
- HZ: `/www/wwwroot/pccsgroup.cn.bak-YYYY-MM-DD/`

To roll back the HK side:
```
ssh root@47.238.4.142
mv /www/wwwroot/pccsgroup.net /www/wwwroot/pccsgroup.net.failed
mv /www/wwwroot/pccsgroup.net.bak-YYYY-MM-DD /www/wwwroot/pccsgroup.net
# nginx config didn't change, no reload needed
```

Same shape for Hangzhou: SSH in, swap the names back.

Clean up old backups periodically (they accumulate):
```
find /www/wwwroot/ -maxdepth 1 -type d -name "pccsgroup.*.bak-*" -mtime +30 -exec rm -rf {} \;
```
(Deletes backups older than 30 days. Only run after you've confirmed enough days of stable prod that older backups are no longer useful.)

## When NOT to use this script

- **Swap day itself** — the first-time swap has a different procedure (see separate swap runbook). This script is for ongoing promotion AFTER the initial swap is complete and `pccsgroup.cn` / `pccsgroup.net` already serve the new static site.
- **Code changes that need review** — if a PR hasn't been reviewed, merge it first, then Publish, then promote. Don't promote broken code.
- **If staging itself is broken** — fix staging first, re-Publish, then promote.

## Future automation (optional)

If you later decide you want Publish to also push to prod automatically (no manual promote step), the GitHub Actions workflow can be extended to run this same logic in CI. Downside: no human checkpoint between content edit and prod. Upside: zero friction for PCCS marketing.

Discussed in `SEO-STATUS.md` and the DEPLOY-PLAN. Decision to make post-launch once we see how PCCS workflow actually goes.
