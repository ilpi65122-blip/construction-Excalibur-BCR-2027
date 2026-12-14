#!/usr/bin/env bash
# Excalibur BCR — install all four apps on one fresh Ubuntu 24.04 VPS in one step (HUB-0016).
#
#   sudo bash install.sh /root/excalibur-install.env
#
# Order: CRM first (the other three read or write it), then Smart Invoice, website, JARVIS.
# Safe to run again: it keeps every password, key and token it made before, pulls the newest
# main of each app, rebuilds, migrates and restarts. An app whose inputs are missing (bot token,
# real company details on the website) is installed but left off, and the summary says why.
#
# It never sets the Telegram webhook, never sends mail and never issues an invoice.
# Secrets go only to /etc/excalibur/*.env (root, group = app user, 0640). Nothing is printed
# except the summary; the CRM data key is shown once at the very end so Geo can store it.
set -Eeuo pipefail
trap 'echo "install.sh: failed at line $LINENO: $BASH_COMMAND" >&2' ERR

CONF=${1:-/root/excalibur-install.env}
[[ -r $CONF ]] || { echo "Missing $CONF (copy install.env.example and fill it in)" >&2; exit 2; }
# shellcheck disable=SC1090
. "$CONF"

: "${ADMIN_EMAIL:?ADMIN_EMAIL is required (Geo e-mail address: logins, certificates, JARVIS mail)}"
SITE_DOMAIN=${SITE_DOMAIN:-excalibur-bcr.nl}
APP_DOMAIN=${APP_DOMAIN:-excalibur-bcr.online}
REPO_BASE=${REPO_BASE:-https://github.com/ilpi65122-blip}
BRANCH=${BRANCH:-main}
GITHUB_TOKEN=${GITHUB_TOKEN:-}
TELEGRAM_BOT_TOKEN=${TELEGRAM_BOT_TOKEN:-}
ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY:-}
AI_MODEL=${AI_MODEL:-claude-sonnet-5-5}
# Test switches (the integration run in a container uses them; leave them at 0 on the VPS).
SKIP_PACKAGES=${SKIP_PACKAGES:-0}
SKIP_TLS=${SKIP_TLS:-0}
SKIP_NGINX=${SKIP_NGINX:-0}
PG_ADMIN=${PG_ADMIN:-sudo -u postgres psql -v ON_ERROR_STOP=1 -qtA}
# Doors are reached through nginx over https; the test run (SKIP_TLS=1) uses the local ports.
HTTP_SCHEME=https
[[ $SKIP_TLS == 1 ]] && HTTP_SCHEME=http
TEST_ALLOW_PLACEHOLDERS=${TEST_ALLOW_PLACEHOLDERS:-0}

CRM_HOST=crm.$APP_DOMAIN
BOT_HOST=bot.$APP_DOMAIN
JARVIS_HOST=jarvis.$APP_DOMAIN
WWW_HOST=www.$SITE_DOMAIN
ETC=/etc/excalibur
SECRETS=$ETC/install-secrets.env # root only: values the installer must remember between runs
LOG=/var/log/excalibur-install.log
NOTES=()

say() { printf '\n== %s\n' "$*"; }
note() { NOTES+=("$*"); }
rand() { openssl rand -base64 32 | tr '+/' '-_' | tr -d '='; }
sha() { printf %s "$1" | sha256sum | cut -c1-64; }
# getkey FILE KEY → value or empty
getkey() { [[ -f $1 ]] && grep -m1 "^$2=" "$1" | cut -d= -f2- || true; }
# setkey FILE KEY VALUE → replaces or appends KEY=VALUE (values never contain newlines)
setkey() {
  local f=$1 k=$2 v=$3
  touch "$f"
  if grep -q "^$k=" "$f"; then
    local tmp; tmp=$(mktemp)
    awk -v k="$k" -v v="$v" 'BEGIN{FS=OFS="="} $1==k{print k "=" v; next} {print}' "$f" >"$tmp"
    cat "$tmp" >"$f"; rm -f "$tmp"
  else
    printf '%s=%s\n' "$k" "$v" >>"$f"
  fi
}
# keep FILE KEY → the stored value, or a new random one stored now
keep() { local v; v=$(getkey "$1" "$2"); [[ -n $v ]] || { v=$(rand); setkey "$1" "$2" "$v"; }; printf %s "$v"; }
as() { local u=$1; shift; sudo -u "$u" -H env PATH="$PATH" npm_config_cache="/var/cache/excalibur-npm/$u" "$@"; }
svc() { systemctl "$@"; }

[[ $EUID -eq 0 ]] || { echo "Run as root (sudo)." >&2; exit 2; }
exec > >(tee -a "$LOG") 2>&1
echo "Excalibur BCR install, $(date -u +%FT%TZ)"

# ---------------------------------------------------------------- 1. packages
if [[ $SKIP_PACKAGES != 1 ]]; then
  say "1/9 System packages (Node 24, PostgreSQL 18, nginx, certbot, firewall)"
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -q
  apt-get install -yq ca-certificates curl gnupg git openssl rsync ufw unattended-upgrades \
    nginx certbot python3-certbot-nginx postgresql-common
  if ! command -v node >/dev/null || [[ $(node -p 'process.versions.node.split(".")[0]') -lt 24 ]]; then
    curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
    apt-get install -yq nodejs
  fi
  if ! dpkg -s postgresql-18 >/dev/null 2>&1; then
    /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y
    apt-get install -yq postgresql-18
  fi
  ufw allow OpenSSH >/dev/null; ufw allow 'Nginx Full' >/dev/null; ufw --force enable >/dev/null
  dpkg-reconfigure -f noninteractive unattended-upgrades >/dev/null || true
else
  say "1/9 System packages: skipped (SKIP_PACKAGES=1)"
fi
command -v node >/dev/null && [[ $(node -p 'process.versions.node.split(".")[0]') -ge 24 ]] \
  || { echo "Node 24 or newer is needed." >&2; exit 1; }

install -d -m 0750 -o root -g root "$ETC"
touch "$SECRETS"; chmod 0600 "$SECRETS"
install -d -m 0755 /var/cache/excalibur-npm

# ---------------------------------------------------------------- 2. users and code
say "2/9 App users and code (branch $BRANCH)"
git_auth=()
[[ -n $GITHUB_TOKEN ]] && git_auth=(-c "http.extraHeader=Authorization: Basic $(printf 'x-access-token:%s' "$GITHUB_TOKEN" | base64 -w0)")
# fetch USER DIR REPO
fetch() {
  local u=$1 dir=$2 repo=$3
  id "$u" >/dev/null 2>&1 || useradd --system --home "$dir" --shell /usr/sbin/nologin "$u"
  install -d -m 0755 -o "$u" -g "$u" "/var/cache/excalibur-npm/$u"
  git config --system --get-all safe.directory 2>/dev/null | grep -qxF "$dir" \
    || git config --system --add safe.directory "$dir"
  if [[ -d $dir/.git ]]; then
    git -C "$dir" "${git_auth[@]}" fetch -q origin "$BRANCH"
    git -C "$dir" checkout -q -B "$BRANCH" FETCH_HEAD
  else
    install -d -m 0755 "$(dirname "$dir")"
    git "${git_auth[@]}" clone -q --branch "$BRANCH" "$REPO_BASE/$repo" "$dir"
  fi
  chown -R "$u:$u" "$dir"
}
fetch excalibur-crm /opt/excalibur/crm construction-Exc-BCR-CRM
fetch excalibur-bot /opt/excalibur/bot construction-Exc-BCR-SmartSys-Inv
fetch excalibur-jarvis /opt/excalibur/jarvis construction-Exc-BCR-JARVIS
fetch excalibur-www /srv/excalibur-www/current construction-Excalibur-BCR-2027

# ---------------------------------------------------------------- 3. databases
say "3/9 Databases (one per app, own role, no rights on the others)"
# db ROLE DB ENVFILE
db() {
  local role=$1 name=$2 env=$3 pw
  pw=$(getkey "$env" DATABASE_URL | sed -n 's#^postgres://[^:]*:\([^@]*\)@.*#\1#p')
  [[ -n $pw ]] || pw=$(rand)
  if [[ -z $($PG_ADMIN -c "select 1 from pg_roles where rolname='$role'") ]]; then
    $PG_ADMIN -c "create role $role login password '$pw'"
  else
    $PG_ADMIN -c "alter role $role password '$pw'"
  fi
  [[ -n $($PG_ADMIN -c "select 1 from pg_database where datname='$name'") ]] \
    || $PG_ADMIN -c "create database $name owner $role"
  $PG_ADMIN -c "revoke all on database $name from public"
  setkey "$env" DATABASE_URL "postgres://$role:$pw@127.0.0.1:5432/$name"
}
db excalibur_crm excalibur_crm "$ETC/crm.env"
db excalibur_bot bot "$ETC/bot.env"
db excalibur_jarvis jarvis "$ETC/jarvis.env"

# ---------------------------------------------------------------- 4. CRM
say "4/9 CRM ($CRM_HOST)"
E=$ETC/crm.env
setkey "$E" NODE_ENV production
setkey "$E" HOST 127.0.0.1
setkey "$E" PORT 3002
setkey "$E" CRM_PUBLIC_ORIGIN "https://$CRM_HOST"
setkey "$E" CRM_FILES_DIR /var/lib/excalibur-crm/files
setkey "$E" CRM_COOKIE_SECURE true
[[ -n $(getkey "$E" CRM_DATA_KEY) ]] || setkey "$E" CRM_DATA_KEY "$(openssl rand -base64 32)"
CRM_DB=$(getkey "$E" DATABASE_URL)
as excalibur-crm bash -c 'cd /opt/excalibur/crm && npm ci --no-audit --no-fund && npm run build' >/dev/null
as excalibur-crm env DATABASE_URL="$CRM_DB" bash -c 'cd /opt/excalibur/crm && npm run -s migrate'
# Geo's login comes first: it also makes the company record the door tokens belong to.
need_user() { [[ -z $($PG_ADMIN -d "$1" -c "select 1 from app_user limit 1" 2>/dev/null) ]]; }
PW=; PW_MADE=0
if need_user excalibur_crm || need_user jarvis; then
  if [[ -t 0 ]]; then
    while [[ ${#PW} -lt 12 ]]; do
      read -rsp "Choose Geo's password for the CRM and JARVIS (12 characters or more, not shown): " PW; echo
    done
  else
    PW=$(rand | cut -c1-20); PW_MADE=1
  fi
fi
if need_user excalibur_crm; then
  as excalibur-crm env DATABASE_URL="$CRM_DB" CRM_NEW_USER_PASSWORD="$PW" bash -c \
    "cd /opt/excalibur/crm && npm run -s create-user -- --email '$ADMIN_EMAIL' --name Geo --role owner --lang en"
fi
# door TOKENKEY TARGETFILE CONSUMER SCOPES → makes a CRM door token once
door() {
  local key=$1 target=$2 consumer=$3 scopes=$4 tok
  [[ -n $(getkey "$target" "$key") ]] && return 0
  tok=$(as excalibur-crm env DATABASE_URL="$CRM_DB" bash -c \
    "cd /opt/excalibur/crm && npm run -s create-door-token -- --consumer $consumer --scopes $scopes" | tail -1)
  [[ $tok =~ ^[A-Za-z0-9_-]{32,}$ ]] || { echo "door token for $consumer not made" >&2; exit 1; }
  setkey "$target" "$key" "$tok"
}
door CRM_TOKEN_SMART_INVOICE "$ETC/bot.env" smartInvoice bot:link,bot:read,bot:write,bot:documents
door CRM_TOKEN_JARVIS "$ETC/jarvis.env" jarvis jarvis:read
door CRM_TOKEN_WEBSITE "$ETC/site-service.env" website leads:create,showcases:read
install -m 0644 /opt/excalibur/crm/deploy/excalibur-crm.service /etc/systemd/system/

# ---------------------------------------------------------------- 5. Smart Invoice
say "5/9 Smart Invoice bot ($BOT_HOST)"
E=$ETC/bot.env
setkey "$E" NODE_ENV production
setkey "$E" PORT 3003
setkey "$E" PUBLIC_BASE_URL "https://$BOT_HOST"
setkey "$E" CRM_BASE_URL "$HTTP_SCHEME://$CRM_HOST/api/v1/bot/"
[[ $SKIP_TLS == 1 ]] && setkey "$E" CRM_BASE_URL "http://127.0.0.1:3002/api/v1/bot/"
setkey "$E" AI_MODEL "$AI_MODEL"
setkey "$E" AI_DAILY_CAP_EUR 5
setkey "$E" WHATSAPP_ENABLED false
setkey "$E" DELIVERY_LIVE false
keep "$E" TELEGRAM_WEBHOOK_SECRET >/dev/null
[[ -n $TELEGRAM_BOT_TOKEN ]] && setkey "$E" TELEGRAM_BOT_TOKEN "$TELEGRAM_BOT_TOKEN"
[[ -n $ANTHROPIC_API_KEY ]] && setkey "$E" ANTHROPIC_API_KEY "$ANTHROPIC_API_KEY"
# JARVIS's token for the bot's door: the bot keeps only its hash.
SI_TOK=$(keep "$SECRETS" SI_TOKEN_JARVIS)
setkey "$E" JARVIS_DOOR_TOKEN_HASHES "$(sha "$SI_TOK")"
as excalibur-bot bash -c 'cd /opt/excalibur/bot && npm ci --no-audit --no-fund && npm run build' >/dev/null
as excalibur-bot env DATABASE_URL="$(getkey "$E" DATABASE_URL)" bash -c 'cd /opt/excalibur/bot && npm run -s migrate'
install -m 0644 /opt/excalibur/bot/deploy/excalibur-bot.service /etc/systemd/system/
BOT_ON=0
if [[ -n $(getkey "$E" TELEGRAM_BOT_TOKEN) && -n $(getkey "$E" ANTHROPIC_API_KEY) ]]; then
  BOT_ON=1
else
  note "Smart Invoice is installed but OFF: it needs TELEGRAM_BOT_TOKEN (from BotFather) and ANTHROPIC_API_KEY in $CONF. Add them and run install.sh again."
fi

# ---------------------------------------------------------------- 6. website
say "6/9 Website ($WWW_HOST)"
E=$ETC/site-service.env
WEB_TOK=$(keep "$SECRETS" WEB_TOKEN_JARVIS)
setkey "$E" CRM_BASE "$HTTP_SCHEME://$CRM_HOST/api/v1"
[[ $SKIP_TLS == 1 ]] && setkey "$E" CRM_BASE "http://127.0.0.1:3002/api/v1"
setkey "$E" WEB_TOKEN_JARVIS_SHA256 "$(sha "$WEB_TOK")"
setkey "$E" REBUILD_CMD "npm run build:production"
setkey "$E" SYNC_MINUTES 15
setkey "$E" SYNC_GAP_MS 3000
W=/srv/excalibur-www/current
as excalibur-www bash -c "cd $W && npm ci --no-audit --no-fund" >/dev/null
WEB_ON=0
WEB_BUILD=build:production
[[ $TEST_ALLOW_PLACEHOLDERS == 1 ]] && WEB_BUILD=build # test run only: never on the VPS
if as excalibur-www bash -c "cd $W && npm run -s $WEB_BUILD" >/var/log/excalibur-www-build.log 2>&1; then
  WEB_ON=1
  setkey "$E" BUILD_VERSION "$(git -C $W rev-parse --short=12 HEAD)"
  setkey "$E" BUILT_AT "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  setkey "$E" PLACEHOLDERS_IN_BUILD 0
else
  note "Website is installed but OFF: the production build refuses while placeholders are left (company details in content/company.json, real photos). See /var/log/excalibur-www-build.log. After those are merged, run install.sh again."
fi
chown -R excalibur-www:excalibur-www "$W"
install -m 0644 "$W/deploy/excalibur-site-service.service" /etc/systemd/system/

# ---------------------------------------------------------------- 7. JARVIS
say "7/9 JARVIS ($JARVIS_HOST)"
E=$ETC/jarvis.env
setkey "$E" NODE_ENV production
setkey "$E" HOST 127.0.0.1
setkey "$E" PORT 3004
setkey "$E" PUBLIC_ORIGIN "https://$JARVIS_HOST"
setkey "$E" CRM_BASE_URL "$HTTP_SCHEME://$CRM_HOST/api/v1/jarvis/"
setkey "$E" MAIL_FROM "jarvis@$SITE_DOMAIN"
setkey "$E" MAIL_TO "$ADMIN_EMAIL"
setkey "$E" OUTBOX_DIR /var/lib/excalibur-jarvis/outbox
setkey "$E" AI_DAILY_CAP_EUR 2.00
if [[ $SKIP_TLS == 1 ]]; then
  setkey "$E" CRM_BASE_URL "http://127.0.0.1:3002/api/v1/jarvis/"
  setkey "$E" WEB_BASE_URL "http://127.0.0.1:8787/api/v1/jarvis/"
  setkey "$E" SI_BASE_URL "http://127.0.0.1:3003/api/v1/jarvis/"
fi
if [[ -n $ANTHROPIC_API_KEY ]]; then
  setkey "$E" ANTHROPIC_API_KEY "$ANTHROPIC_API_KEY"; setkey "$E" AI_MODEL "$AI_MODEL"
fi
# A door JARVIS reads only when that app is on; off = JARVIS says "door off", not "down".
if [[ $WEB_ON == 1 ]]; then setkey "$E" WEB_TOKEN_JARVIS "$WEB_TOK"; else sed -i '/^WEB_TOKEN_JARVIS=/d' "$E"; fi
if [[ $BOT_ON == 1 ]]; then setkey "$E" SI_TOKEN_JARVIS "$SI_TOK"; else sed -i '/^SI_TOKEN_JARVIS=/d' "$E"; fi
as excalibur-jarvis bash -c 'cd /opt/excalibur/jarvis && npm ci --no-audit --no-fund && npm run build' >/dev/null
if need_user jarvis; then
  as excalibur-jarvis env DATABASE_URL="$(getkey "$E" DATABASE_URL)" JARVIS_NEW_PASSWORD="$PW" bash -c \
    "cd /opt/excalibur/jarvis && npm run -s create-user -- --email '$ADMIN_EMAIL' --lang en"
fi
install -m 0644 /opt/excalibur/jarvis/deploy/excalibur-jarvis.service /etc/systemd/system/

# systemd reads these as root; the apps never read them themselves.
for app in crm bot jarvis site-service; do
  u=excalibur-$app; [[ $app == site-service ]] && u=excalibur-www
  chown root:"$u" "$ETC/$app.env"; chmod 0640 "$ETC/$app.env"
done

# ---------------------------------------------------------------- 8. start, in order
say "8/9 Start: CRM, then bot, website, JARVIS"
svc daemon-reload
svc enable excalibur-crm >/dev/null 2>&1 || true
svc restart excalibur-crm
wait_up() { for _ in $(seq 1 30); do curl -fsS "$1" >/dev/null 2>&1 && return 0; sleep 1; done; echo "not answering: $1" >&2; return 1; }
wait_up http://127.0.0.1:3002/api/v1/health
if [[ $BOT_ON == 1 ]]; then svc enable excalibur-bot >/dev/null 2>&1 || true; svc restart excalibur-bot; wait_up http://127.0.0.1:3003/health
else svc disable --now excalibur-bot >/dev/null 2>&1 || true; fi
if [[ $WEB_ON == 1 ]]; then svc enable excalibur-site-service >/dev/null 2>&1 || true; svc restart excalibur-site-service
else svc disable --now excalibur-site-service >/dev/null 2>&1 || true; fi
svc enable excalibur-jarvis >/dev/null 2>&1 || true
svc restart excalibur-jarvis
wait_up http://127.0.0.1:3004/health

# ---------------------------------------------------------------- 9. nginx, certificates, backup
say "9/9 nginx, certificates, nightly backup"
if [[ $SKIP_NGINX != 1 ]]; then
  install -d /var/www/letsencrypt
  install -m 0644 /opt/excalibur/crm/deploy/nginx-crm.conf "/etc/nginx/sites-available/$CRM_HOST"
  install -m 0644 /opt/excalibur/jarvis/deploy/nginx-jarvis.conf "/etc/nginx/sites-available/$JARVIS_HOST"
  sites=("$CRM_HOST" "$JARVIS_HOST")
  if [[ $BOT_ON == 1 ]]; then
    install -m 0644 /opt/excalibur/bot/deploy/nginx-bot.conf "/etc/nginx/sites-available/$BOT_HOST"; sites+=("$BOT_HOST")
  fi
  for s in "${sites[@]}"; do
    # certbot --nginx rewrites these files; keep its version on a re-run
    [[ -L /etc/nginx/sites-enabled/$s ]] || ln -s "/etc/nginx/sites-available/$s" "/etc/nginx/sites-enabled/$s"
  done
  rm -f /etc/nginx/sites-enabled/default
  nginx -t; svc reload nginx
  if [[ $SKIP_TLS != 1 ]]; then
    args=(); for s in "${sites[@]}"; do args+=(-d "$s"); done
    certbot --nginx -n --agree-tos -m "$ADMIN_EMAIL" --redirect --keep-until-expiring "${args[@]}"
  fi
  if [[ $WEB_ON == 1 && $SKIP_TLS == 1 ]]; then
    note "Website nginx site not installed: it needs its certificate (SKIP_TLS=1)."
  elif [[ $WEB_ON == 1 ]]; then
    if [[ $SKIP_TLS != 1 && ! -d /etc/letsencrypt/live/$SITE_DOMAIN ]]; then
      # first certificate: a temporary port-80 site answers the challenge (renewals use the real one)
      cat >/etc/nginx/sites-enabled/acme-tmp <<EOF
server { listen 80; listen [::]:80; server_name $SITE_DOMAIN $WWW_HOST;
  location /.well-known/acme-challenge/ { root /var/www/letsencrypt; } location / { return 404; } }
EOF
      nginx -t; svc reload nginx
      certbot certonly --webroot -w /var/www/letsencrypt -n --agree-tos -m "$ADMIN_EMAIL" \
        --cert-name "$SITE_DOMAIN" -d "$SITE_DOMAIN" -d "$WWW_HOST"
      rm -f /etc/nginx/sites-enabled/acme-tmp
    fi
    install -m 0644 "$W/deploy/nginx-www.conf" "/etc/nginx/sites-available/$WWW_HOST"
    ln -sf "/etc/nginx/sites-available/$WWW_HOST" "/etc/nginx/sites-enabled/$WWW_HOST"
    nginx -t; svc reload nginx
  fi
  [[ $SKIP_TLS == 1 ]] || install -m 0755 /dev/stdin /etc/letsencrypt/renewal-hooks/deploy/reload-nginx <<'EOF'
#!/bin/sh
systemctl reload nginx
EOF
fi
install -m 0755 "$W/deploy/vps/backup.sh" /usr/local/sbin/excalibur-backup
install -m 0644 /dev/stdin /etc/cron.d/excalibur-backup <<'EOF'
# Nightly backup of the three databases and the CRM files (HUB-0016), 02:30 server time.
30 2 * * * root /usr/local/sbin/excalibur-backup >>/var/log/excalibur-backup.log 2>&1
EOF

# ---------------------------------------------------------------- summary
say "Done"
check() { if curl -fsS -o /dev/null "$2"; then echo "  ok   $1"; else echo "  FAIL $1 ($2)"; fi; }
check CRM "$HTTP_SCHEME://$CRM_HOST/api/v1/health"
check JARVIS "$HTTP_SCHEME://$JARVIS_HOST/health"
[[ $BOT_ON == 1 ]] && check "Smart Invoice" "$HTTP_SCHEME://$BOT_HOST/health"
[[ $WEB_ON == 1 ]] && check Website "$HTTP_SCHEME://$WWW_HOST/"
for n in "${NOTES[@]}"; do echo "  NOTE $n"; done
if [[ $PW_MADE == 1 ]]; then
  setkey "$SECRETS" FIRST_PASSWORD_FOR_ADMIN "$PW"
fi
unset PW
echo
echo "  Telegram webhook: not set. When Geo says go: see deploy/vps/README.md, step 'Bot live'."
echo "  Two secrets to put in the password manager NOW (never printed or logged):"
echo "    sudo grep -E '^CRM_DATA_KEY=' $ETC/crm.env              (without it KvK/BTW/IBAN can never be read again)"
[[ $PW_MADE == 1 ]] && echo "    sudo grep FIRST_PASSWORD_FOR_ADMIN $SECRETS   (first login of $ADMIN_EMAIL; then delete that line)"
exit 0
