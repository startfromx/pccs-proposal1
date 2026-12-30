#!/bin/bash
#
# promote-to-prod.sh
#
# Promotes the current state of staging.pccsgroup.cn to BOTH production sites.
# Run this on the HK Aliyun box (47.238.4.142), where staging lives.
#
# What it does:
#   1. Validates staging folder exists and looks right
#   2. Asks you to confirm (type "yes")
#   3. Local rsync: HK staging → HK pccsgroup.net
#   4. Remote rsync: HK staging → Hangzhou pccsgroup.cn (over SSH)
#   5. Prints a summary
#
# What it does NOT do:
#   - Does not swap folders (that's one-time, swap day only)
#   - Does not reload nginx (nothing changes in nginx config on routine promotes)
#   - Does not sync admin/ to prod (admin lives only on staging)
#
# Usage:
#   ssh root@47.238.4.142
#   sudo bash /root/promote-to-prod.sh
#
# Rollback if something goes wrong AFTER promotion:
#   The last-known-good is on the Hangzhou + HK boxes themselves as
#   /www/wwwroot/pccsgroup.net.bak-YYYY-MM-DD/ and
#   /www/wwwroot/pccsgroup.cn.bak-YYYY-MM-DD/
#   (this script creates those timestamped backups automatically before syncing)
#

set -euo pipefail

usage() {
    cat <<'EOF'
Usage: promote-to-prod.sh [--dry-run | --go | --help]
  --dry-run   Show what would happen without changing anything (rsync -n)
  --go        Skip confirmation prompt (used by GH Actions)
  (no flag)   Interactive mode — prompts "yes" to continue
EOF
}

DRY_RUN=false
AUTO_CONFIRM=false
if [ "$#" -gt 1 ]; then
    usage >&2
    exit 2
fi
case "${1:-}" in
    '') ;;
    --dry-run) DRY_RUN=true ;;
    --go) AUTO_CONFIRM=true ;;
    --help) usage; exit 0 ;;
    *) usage >&2; exit 2 ;;
esac

STAGING_DIR="/www/wwwroot/staging.pccsgroup.cn"
LOCAL_PROD="/www/wwwroot/pccsgroup.net"
REMOTE_HOST="121.40.51.225"
REMOTE_PROD="/www/wwwroot/pccsgroup.cn"
SSH_KEY="/root/.ssh/pccs_aliyun_deploy"
TODAY=$(date +%F)

echo "========================================="
echo " PCCS promote-to-prod"
echo "========================================="
echo " Source (HK staging): $STAGING_DIR"
echo " Target 1 (HK prod) : $LOCAL_PROD"
echo " Target 2 (HZ prod) : root@$REMOTE_HOST:$REMOTE_PROD"
echo " Date               : $TODAY"
echo "========================================="
echo

# --- Pre-flight checks ---

if [ ! -d "$STAGING_DIR" ]; then
    echo "ERROR: staging folder not found at $STAGING_DIR"
    exit 1
fi

if [ ! -f "$STAGING_DIR/index.html" ]; then
    echo "ERROR: staging folder exists but has no index.html — did Publish complete?"
    exit 1
fi

if [ ! -f "$SSH_KEY" ]; then
    echo "ERROR: SSH key for Hangzhou not found at $SSH_KEY"
    echo "Ask the dev team to install it (see deploy/README.md)."
    exit 1
fi

# Quick sanity: how many files? how old is index.html?
FILES_COUNT=$(find "$STAGING_DIR" -type f | wc -l)
INDEX_MTIME=$(stat -c %y "$STAGING_DIR/index.html" 2>/dev/null || stat -f %Sm "$STAGING_DIR/index.html")
echo "Staging contains $FILES_COUNT files. index.html last modified: $INDEX_MTIME"
echo

# --- Confirm ---

if [ "$DRY_RUN" = true ]; then
    echo "[DRY-RUN] Skipping confirmation prompt."
elif [ "$AUTO_CONFIRM" = false ]; then
    read -r -p "Proceed with promotion to BOTH pccsgroup.net and pccsgroup.cn? Type 'yes' to continue: " CONFIRM
    if [ "$CONFIRM" != "yes" ]; then
        echo "Aborted. Nothing changed."
        exit 0
    fi
fi

# --- Local backup (HK) ---

BACKUP_HK="/www/wwwroot/pccsgroup.net.bak-$TODAY"
if [ -d "$LOCAL_PROD" ]; then
    if [ "$DRY_RUN" = true ]; then
        echo "[DRY-RUN] Skipping local backup: cp -a $LOCAL_PROD $BACKUP_HK"
    else
        echo "Creating local backup: $BACKUP_HK"
        if [ -d "$BACKUP_HK" ]; then
            # Append time if a backup from today already exists
            BACKUP_HK="/www/wwwroot/pccsgroup.net.bak-$TODAY-$(date +%H%M)"
        fi
        cp -a "$LOCAL_PROD" "$BACKUP_HK"
        echo "Backup created at $BACKUP_HK"
        echo
    fi
fi

# --- Sync HK: staging -> pccsgroup.net ---

echo "[1/2] Syncing HK staging -> HK pccsgroup.net ..."
if [ "$DRY_RUN" = true ]; then
    echo "[DRY-RUN] rsync -a -n --delete --exclude='.well-known/' --exclude='.user.ini' --exclude='.htaccess' --exclude='admin/' --exclude='scripts/' $STAGING_DIR/ $LOCAL_PROD/"
    rsync -a -n --delete \
        --exclude='.well-known/' \
        --exclude='.user.ini' \
        --exclude='.htaccess' \
        --exclude='admin/' \
        --exclude='scripts/' \
        "$STAGING_DIR/" "$LOCAL_PROD/"
else
    rsync -a --delete \
        --exclude='.well-known/' \
        --exclude='.user.ini' \
        --exclude='.htaccess' \
        --exclude='admin/' \
        --exclude='scripts/' \
        "$STAGING_DIR/" "$LOCAL_PROD/"
fi
echo "Done."
echo

# --- Remote backup (Hangzhou) ---

echo "Creating remote backup on Hangzhou..."
BACKUP_HZ="/www/wwwroot/pccsgroup.cn.bak-$TODAY"
if [ "$DRY_RUN" = true ]; then
    echo "[DRY-RUN] Skipping remote backup on Hangzhou: ssh ... cp -a $REMOTE_PROD $BACKUP_HZ"
else
    ssh -i "$SSH_KEY" -o StrictHostKeyChecking=no root@"$REMOTE_HOST" "
      if [ -d $REMOTE_PROD ]; then
        DEST=$BACKUP_HZ
        if [ -d \$DEST ]; then DEST=${BACKUP_HZ}-\$(date +%H%M); fi
        cp -a $REMOTE_PROD \$DEST
        echo \"Remote backup: \$DEST\"
      fi
    "
fi
echo

# --- Sync HZ: staging -> pccsgroup.cn ---

echo "[2/2] Syncing HK staging -> Hangzhou pccsgroup.cn ..."
if [ "$DRY_RUN" = true ]; then
    echo "[DRY-RUN] rsync -az -n --delete --exclude='.well-known/' --exclude='.user.ini' --exclude='.htaccess' --exclude='admin/' --exclude='scripts/' -e 'ssh -i $SSH_KEY -o StrictHostKeyChecking=no' $STAGING_DIR/ root@$REMOTE_HOST:$REMOTE_PROD/"
    rsync -az -n --delete \
        --exclude='.well-known/' \
        --exclude='.user.ini' \
        --exclude='.htaccess' \
        --exclude='admin/' \
        --exclude='scripts/' \
        -e "ssh -i $SSH_KEY -o StrictHostKeyChecking=no" \
        "$STAGING_DIR/" "root@$REMOTE_HOST:$REMOTE_PROD/"
else
    rsync -az --delete \
        --exclude='.well-known/' \
        --exclude='.user.ini' \
        --exclude='.htaccess' \
        --exclude='admin/' \
        --exclude='scripts/' \
        -e "ssh -i $SSH_KEY -o StrictHostKeyChecking=no" \
        "$STAGING_DIR/" "root@$REMOTE_HOST:$REMOTE_PROD/"
fi
echo "Done."
echo

# --- Done ---

echo "========================================="
echo " Promotion complete at $(date)"
echo "========================================="
echo " HK pccsgroup.net : updated from staging"
echo " HZ pccsgroup.cn  : updated from staging"
echo
echo "Backups to roll back if needed:"
echo "  HK: $BACKUP_HK"
echo "  HZ: root@$REMOTE_HOST:$BACKUP_HZ"
echo
echo "Verify:"
echo "  - https://www.pccsgroup.net/"
echo "  - https://www.pccsgroup.cn/"
echo
