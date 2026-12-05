---
owner: Geo
home: hub repo · docs/shared (synced to every repo)
readers: AI → AI, AI → human
shape: templates/adr.md
gate: human sign-off
---

# ADR-0002 — Host all four projects on one dedicated Hostinger VPS (KVM 2)

## Status

Proposed — 5 December 2026. Geo chose Hostinger; the plan is Claude's recommendation and waits for Geo to buy it.

## Context

Geo hosts his other apps on Hostinger. The four projects are small: a static website, a Node API + worker + PostgreSQL (CRM), a chat bot (Smart Invoice) and a scheduled supervisor (JARVIS). Excalibur BCR's data includes contractor money, freelancer IBANs and hours, so it should not share a server with the owner's other clients' apps.

Hostinger VPS plans on 5 December 2026 (24-month term, Cyber Week price, renewal in brackets, USD):

| Plan | vCPU | RAM | NVMe | Price/month |
|---|---|---|---|---|
| KVM 1 | 1 | 4 GB | 50 GB | 6.49 (11.99) |
| **KVM 2** | **2** | **8 GB** | **100 GB** | **8.79 (14.99)** |
| KVM 4 | 4 | 16 GB | 200 GB | 12.99 (28.99), free weekly backups |
| KVM 8 | 8 | 32 GB | 400 GB | 25.99 (49.99) |

Source: hostinger.com/pricing/vps-hosting, checked 5 December 2026. Prices change; check before buying.

## Decision

- Buy **one KVM 2** VPS, **EU data centre** (GDPR; Netherlands or nearest EU option), Ubuntu LTS, dedicated to Excalibur BCR.
- On it: nginx (TLS via Let's Encrypt) in front of the addresses in ADR-0004: `www.excalibur-bcr.nl` (website, static files), `crm.excalibur-bcr.online` (CRM web + API), `bot.excalibur-bcr.online` (Smart Invoice webhooks), `jarvis.excalibur-bcr.online` (JARVIS, login required); PostgreSQL for the CRM; each repo deployed as its own system user and systemd service.
- Nightly `pg_dump` + file backup copied off the server; Hostinger snapshot before every release.
- Deploy by SSH with scripts in each project (`deploy/`), not through the Hostinger MCP (rule 8).

## Alternatives

1. **KVM 1** (4 GB): too tight once PostgreSQL, PDF rendering and a WhatsApp client run together.
2. **KVM 4** (16 GB, weekly backups included): comfortable but about double the renewal cost; upgrade in place if monitoring shows > 70 % memory or if WhatsApp runs through a headless browser.
3. **Shared on the owner's existing VPS**: cheaper, but mixes client data and one incident hits every app.
4. **Website on Hostinger shared/static hosting, apps on VPS**: possible later; one VPS is simpler to start.

## Consequences

- About USD 211 upfront for 24 months, then about USD 15/month.
- Single server = single point of failure; acceptable at this size, mitigated by off-server backups and a written restore runbook (ticket in the first CRM sprint).
- Geo creates the account and VPS himself; Claude never handles the payment or the root password. SSH keys only.
