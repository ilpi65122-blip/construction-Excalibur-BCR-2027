---
owner: Geo
home: hub repo · docs/shared/adr (synced to every repo)
readers: AI → AI, AI → human
shape: templates/adr.md
gate: human sign-off
---

# ADR-0004 — excalibur-bcr.nl for the public, excalibur-bcr.online for the apps

## Status

Proposed — 5 December 2026. Geo owns both domains; the mapping is Claude's proposal.

## Context

Geo has two domains: `excalibur-bcr.nl` and `excalibur-bcr.online`. Customers are mostly Dutch contractors, who trust a `.nl` address. The CRM, the bot and JARVIS are private tools that hold financial data.

## Decision

| Address | What | Repo |
|---|---|---|
| `excalibur-bcr.nl`, `www.excalibur-bcr.nl` | Public website (`/en/` default, `/nl/`, `/pl/`) | hub (01 Website) |
| `@excalibur-bcr.nl` | E-mail: invoices, productiebonnen, quotes are sent from here | — |
| `crm.excalibur-bcr.online` | CRM web app and its API (`/api/v1/…`), incl. the lead intake and showcase feed | 02 CRM |
| `bot.excalibur-bcr.online` | Smart Invoice webhooks (Telegram now, WhatsApp later) and its small admin page | 03 Smart Invoice |
| `jarvis.excalibur-bcr.online` | JARVIS dashboard, reports, Review gate (login required) | 04 JARVIS |
| `excalibur-bcr.online` (apex) | Redirect to `https://www.excalibur-bcr.nl` | — |

All on the one VPS (ADR-0002), behind nginx with Let's Encrypt certificates. DNS: A records of both domains point to the VPS; e-mail DNS (SPF, DKIM, DMARC) on `.nl`.

## Alternatives

1. **Everything on `.nl`** (`crm.excalibur-bcr.nl` …): one domain to manage, but the private apps share the public brand's cookie scope and are easier to guess.
2. **`.online` for the website**: less trusted by Dutch contractors and worse for local search.

## Consequences

- A bug in the public website cannot read CRM session cookies (different registrable domain).
- Search engines only see `.nl`; the app subdomains send `noindex`.
- Geo keeps both domains renewed; losing `.online` would take the apps offline, so both go on auto-renew.
