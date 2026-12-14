#!/usr/bin/env bash
# Excalibur BCR — nightly backup (HUB-0016). Installed by install.sh as /usr/local/sbin/excalibur-backup,
# run by /etc/cron.d/excalibur-backup at 02:30. Keeps 14 nights in /var/backups/excalibur.
# What it holds: the three databases (custom format, for pg_restore) and the CRM files folder
# (issued invoice PDFs must be kept 7 years). What it never holds: /etc/excalibur (keys and tokens).
# Hostinger's weekly VPS backup copies this folder off the server; for a daily copy elsewhere,
# set BACKUP_RSYNC_TARGET in /etc/excalibur/install-secrets.env (e.g. user@host:excalibur/).
set -euo pipefail
OUT=/var/backups/excalibur/$(date -u +%Y-%m-%d)
install -d -m 0700 "$OUT"
for db in excalibur_crm bot jarvis; do
  # shellcheck disable=SC2024 # root writes the file on purpose (0700 folder)
  sudo -u postgres pg_dump -Fc "$db" >"$OUT/$db.dump"
done
[[ -d /var/lib/excalibur-crm/files ]] && tar -C /var/lib/excalibur-crm -czf "$OUT/crm-files.tgz" files
find /var/backups/excalibur -mindepth 1 -maxdepth 1 -type d -mtime +14 -exec rm -rf {} +
TARGET=$(grep -m1 '^BACKUP_RSYNC_TARGET=' /etc/excalibur/install-secrets.env 2>/dev/null | cut -d= -f2- || true)
[[ -n $TARGET ]] && rsync -a --delete /var/backups/excalibur/ "$TARGET"
echo "$(date -u +%FT%TZ) backup ok: $OUT"
