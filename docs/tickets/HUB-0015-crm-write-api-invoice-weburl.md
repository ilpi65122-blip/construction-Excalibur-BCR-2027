---
owner: Geo
home: construction-Excalibur-BCR-2027 · docs/tickets
readers: AI → AI
shape: templates/ticket.md
gate: human sign-off
status: done
labels: [project:hub, type:spec]
depends_on: [HUB-0002, HUB-0010]
---

# HUB-0015 — crm-write-api: link to the invoice in the CRM (`webUrl`)

## Expected behaviour

After a staff member makes an invoice draft in chat, the bot's reply links to that invoice's page in the CRM web app, and the link works.

## Actual behaviour

The contract named no web address for an invoice. The bot (SI-0011) builds `{CRM_WEB_URL}/invoices/{id}`, but the CRM web app uses hash routes (`#/invoices/{id}`, CRM main 86a3c49 `web/src/App.tsx`), so that link lands on the home page. Smart Invoice review `docs/reviews/SI-milestone-3-findings.md` row 14 left this to a hub ticket.

## Decision

The CRM returns `webUrl` on the invoice-draft answer and on `GET /invoices/{invoiceId}`, built from `CRM_PUBLIC_ORIGIN` and its own route. The bot shows it as received. Alternative weighed: pin a path pattern the bot builds (`{origin}/#/invoices/{id}`): no CRM change, but the bot would need its own copy of the CRM origin and would break the day the CRM changes its routes. The CRM owns its web addresses, so it hands them out.

## Acceptance criteria

- [x] §6 answer example and text carry `webUrl` (absolute https, CRM-built, needs CRM login, bot shows as received, no link when absent).
- [x] `GET /invoices/{invoiceId}` carries the same field.
- [x] Test WA-28; revision v1 rev. 4 recorded.

## Files it may touch

`docs/shared/contracts/crm-write-api.md`, this ticket.

## Next tickets this unblocks

CRM: add `webUrl` = `CRM_PUBLIC_ORIGIN` (trailing slash trimmed) + `/#/invoices/{id}` to the bot invoice answers (`src/api/bot/invoices.ts`). Smart Invoice: show `webUrl` from the answer in `invoiceDraftMade`, no link when absent; drop `CRM_WEB_URL` from config, `.env.example` and `deploy/README.md`.
