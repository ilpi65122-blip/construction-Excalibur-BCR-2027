---
owner: Geo
home: hub repo · deploy/vps
readers: human → human, AI → human
shape: runbook
gate: Geo says go
---

# Going live on one VPS — all four apps (HUB-0016)

One script installs the CRM, Smart Invoice, the website and JARVIS on a fresh Hostinger VPS, in
the right order (CRM first), with their databases, door tokens, nginx, certificates and a nightly
backup. Run it again any time to update: it keeps every key and token and pulls the newest `main`.

Nothing here buys anything, sets the Telegram webhook, sends mail or issues an invoice.

## The server (recommendation, prices checked 14 Dec 2026)

**Hostinger KVM 2**: 2 vCPU, 8 GB RAM, 100 GB NVMe, 8 TB traffic, free weekly backups.
**$8.79 a month on the 24-month term ($210.96 paid up front), renews at $14.99 a month.**
Data centre: **Germany** (closest EU site to the Netherlands; France, UK and Lithuania are the
others). System: **Ubuntu 24.04**, no control panel. Why this plan: all four apps plus PostgreSQL
use well under 4 GB; KVM 1 (4 GB) leaves no room for PDF rendering and a later WhatsApp client;
KVM 4 ($12.99, renews $28.99) is the in-place upgrade if memory stays above 70 %. Source:
hostinger.com/vps-hosting. Decision record: `docs/shared/adr/0002-hosting-hostinger-vps.md`.

## Before the script (Geo, about 15 minutes)

1. Buy the KVM 2 as above; choose Ubuntu 24.04 and set an SSH key or root password.
2. DNS, at the registrar of each domain, `A` records to the VPS's IPv4 address
   (and `AAAA` to its IPv6 address if Hostinger shows one):
   `crm.excalibur-bcr.online`, `bot.excalibur-bcr.online`, `jarvis.excalibur-bcr.online`,
   `excalibur-bcr.nl`, `www.excalibur-bcr.nl`. Keep the existing `MX` records (e-mail) as they are.
3. A read-only GitHub token: github.com → Settings → Developer settings → Fine-grained tokens →
   only the four Excalibur repositories → Repository permissions → Contents: Read-only.
4. Optional now, needed for the bot: a Telegram bot token from @BotFather, and an Anthropic API key.

## Run it

```sh
ssh root@<VPS address>
git clone https://<github token>@github.com/ilpi65122-blip/construction-Excalibur-BCR-2027 /root/excalibur-hub
cp /root/excalibur-hub/deploy/vps/install.env.example /root/excalibur-install.env
chmod 600 /root/excalibur-install.env
nano /root/excalibur-install.env          # ADMIN_EMAIL, GITHUB_TOKEN, and the optional tokens
bash /root/excalibur-hub/deploy/vps/install.sh /root/excalibur-install.env
```

It asks once for Geo's password (CRM and JARVIS, 12 characters or more). About 10 minutes. The end
shows `ok` or `FAIL` per app and a `NOTE` for anything left off on purpose. Full log:
`/var/log/excalibur-install.log` (no secrets in it).

Right after: store the CRM data key in the password manager (`sudo grep CRM_DATA_KEY /etc/excalibur/crm.env`).
Without it KvK, BTW and IBAN can never be read again; it is on purpose not in the backups.

## What is left off until its input exists

| App | Off until | Then |
|---|---|---|
| Smart Invoice | `TELEGRAM_BOT_TOKEN` and `ANTHROPIC_API_KEY` in the install file | run the script again |
| Website | real company details in `content/company.json` and real photos merged on `main` (the production build refuses placeholders) | run the script again |
| JARVIS weekly wording | `ANTHROPIC_API_KEY` (cap € 2 a day) | numbers-only report until then |

JARVIS reads only the apps that are on; it shows the others as "door off", not as down.

## After the script (Geo)

1. Log in at `https://crm.excalibur-bcr.online` and fill in the **Company** screen (KvK, BTW, IBAN, address).
   Until then the CRM refuses to issue invoices.
2. Log in at `https://jarvis.excalibur-bcr.online`; `/runs` shows `readCrm: ok`.
3. The checks in each app's `deploy/README.md` go-live checklist.

## Bot live (only when Geo says go)

```sh
cd /opt/excalibur/bot
sudo -u excalibur-bot env $(sudo grep -E '^(TELEGRAM_BOT_TOKEN|TELEGRAM_WEBHOOK_SECRET|PUBLIC_BASE_URL)=' /etc/excalibur/bot.env | xargs) npm run set-webhook -- --yes
```

Sending PDFs to contractors stays off (`DELIVERY_LIVE=false`) until Geo switches it in writing.

## Where things are

| | CRM | Smart Invoice | JARVIS | Website |
|---|---|---|---|---|
| Code | `/opt/excalibur/crm` | `/opt/excalibur/bot` | `/opt/excalibur/jarvis` | `/srv/excalibur-www/current` |
| Settings | `/etc/excalibur/crm.env` | `bot.env` | `jarvis.env` | `site-service.env` |
| Service | `excalibur-crm` | `excalibur-bot` | `excalibur-jarvis` | `excalibur-site-service` |
| Port | 3002 | 3003 | 3004 | 8787 |
| Database | `excalibur_crm` | `bot` | `jarvis` | — |

Logs: `journalctl -u <service> -n 100`. Backup: every night 02:30 to `/var/backups/excalibur`
(14 nights kept; Hostinger's weekly backup copies it off the server). Restore one database:
`sudo -u postgres pg_restore --clean -d <database> /var/backups/excalibur/<date>/<database>.dump`.

## Update and roll back

Update all four: run the script again (same command). Before a big update, take a Hostinger
snapshot (hPanel → VPS → Snapshots). Roll back: restore that snapshot.

## How it was tested (14 Dec 2026)

In an Ubuntu 24.04 container with PostgreSQL 16 and Node 24, packages and certificates skipped
(`SKIP_PACKAGES=1 SKIP_TLS=1`), a stand-in for systemd, synthetic data only: all four services
started, nginx routed the three app hosts, JARVIS read CRM, website and bot doors (`ok`), and a
second run kept every key, token and login. Not tested there: the package install (Node, PostgreSQL 18
from their own repositories) and Let's Encrypt, which need a real server with DNS.
