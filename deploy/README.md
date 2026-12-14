# Deploying www.excalibur-bcr.nl (not done yet)

Going live is Geo's decision and waits for: the Hostinger VPS (ADR-0002), the company details (KvK, BTW, address, e-mail, phone) in `content/company.json`, real photos replacing every `PH-*` placeholder, a native check of the Dutch and Polish text (ADR-0003), and the trademark check in `assets/logo/README.md`. `npm run build:production` refuses to build while any placeholder is left.

All four apps are installed together by `deploy/vps/install.sh` (runbook: `deploy/vps/README.md`); it leaves the website off until the production build passes. The steps below are what it does for the website:

1. VPS: user `excalibur-www`, Node 24, nginx, certbot for `excalibur-bcr.nl` and `www.excalibur-bcr.nl`.
2. `git clone` to `/srv/excalibur-www/current`, `npm ci`, `npm run build:production`.
3. Secrets: `/etc/excalibur/site-service.env` from `site-service.env.example` (tokens from the CRM and JARVIS, chmod 600).
4. `deploy/excalibur-site-service.service` → `/etc/systemd/system/`, `systemctl enable --now excalibur-site-service`.
5. `deploy/nginx-www.conf` → `/etc/nginx/sites-enabled/`, `nginx -t && systemctl reload nginx`.
6. Check with the JARVIS token `$T` (only its hash is in the site env): `curl -H "Authorization: Bearer $T" https://www.excalibur-bcr.nl/api/v1/jarvis/health` shows `placeholdersInBuild: 0`.
