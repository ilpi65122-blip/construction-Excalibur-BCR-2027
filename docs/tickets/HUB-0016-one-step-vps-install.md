---
owner: Geo
home: construction-Excalibur-BCR-2027 · docs/tickets
readers: AI → AI
shape: templates/ticket.md
gate: human sign-off
status: done
labels: [project:hub, type:chore]
depends_on: [CRM-0055, SI-0008, JV-0020, WEB-0009]
---

# HUB-0016 — Run all four apps together; one-step VPS install

Geo, 14 Dec 2026: "continue without asking for approvals". Goal: everything for going live that does not need him.

## Integration run (14 Dec 2026, current main of all four repos, synthetic data)
CRM (real), Smart Invoice (real flow and CRM client; scripted parser instead of Claude, recording sender instead of Telegram), website site service, JARVIS, each on its own PostgreSQL database.
- Website forms → CRM lead intake: quote (pl) and freelancer (nl) arrive as leads. ok
- CRM showcase published → site service sync → image downloaded, site rebuilt, page in en/pl. ok
- Chat: `/start <code>` links a freelancer; "mon tue 7.5h FIN P-2026-901" → read-back → Yes → entries in the CRM week; `/stop` unlinks. ok
- JARVIS: `readCrm ok (full, 24 requests)`, `readWeb ok (3)`, `readBot ok (3)`; 4 red warnings on the seeded project with the expected numbers (margin −56.55 % checked by hand), e-mails written to the outbox only.
- CRM: sales draft issued after the Company screen was complete; PDF written.
No contract mismatch found between the apps.

## Found and fixed
1. Site service unit: under `ProtectSystem=strict` every showcase rebuild failed (Astro writes `.astro/` and `node_modules/.astro/`). Reproduced with a read-only mount; fixed in `deploy/excalibur-site-service.service` (ReadWritePaths).
2. `deploy/nginx-www.conf`: port 80 answered 444 to everything, so Let's Encrypt renewals (http-01) would fail and the certificate would expire after 90 days. Port 80 now serves the ACME challenge, refuses `/api/` (C1) and redirects pages to https.
3. Order: the CRM's `create-door-token` needs the company record, which only `create-user` makes. The installer makes Geo's login before the door tokens.

## Acceptance criteria
- [x] `deploy/vps/install.sh` installs all four apps on Ubuntu 24.04 in one run, CRM first; re-running keeps keys, tokens and logins (tested twice)
- [x] Apps whose inputs are missing (bot token, real company details) are installed but left off, with a note; JARVIS then shows "door off"
- [x] No secret in the install log; CRM data key shown only by a root `grep`
- [x] Nightly backup of the three databases and the CRM files (`deploy/vps/backup.sh`)
- [x] Plain runbook with the Hostinger recommendation (`deploy/vps/README.md`)
- [ ] Package install and Let's Encrypt run on a real VPS (needs Geo's server)

## Files it may touch
`deploy/vps/*`, `deploy/excalibur-site-service.service`, `deploy/nginx-www.conf`, `deploy/README.md`, `CHANGELOG.md`, this ticket.
