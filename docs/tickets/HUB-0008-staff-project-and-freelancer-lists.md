---
owner: Geo
home: construction-Excalibur-BCR-2027 · docs/tickets
readers: AI → AI
shape: templates/ticket.md
gate: human sign-off
status: done
labels: [project:hub, type:spec]
depends_on: [HUB-0002, CRM-0003]
---

# HUB-0008 — Staff project and freelancer lists in crm-write-api

## Expected behaviour

A manager using the Smart Invoice bot can pick a project and then a freelancer on it **by name**, and log hours or request a productiebon for that freelancer.

## Actual behaviour

`crm-write-api` v1 lets a staff actor write for any freelancer, but gives no way to list projects or a project's freelancers, so the bot only knows ids (finding from the Smart Invoice build).

## Acceptance criteria

- [x] `GET /projects?status=` returns the projects the actor may work on, with exactly the fields of `GET /projects/{projectId}`.
- [x] `GET /projects/{projectId}/freelancers` is staff only and returns freelancer id, display name and assignment dates; no rates, contact data, chat id or role.
- [x] Nothing new about amounts, rates or VAT crosses the door; a freelancer never sees another freelancer's name.
- [x] Additive within v1 (C4); revision recorded in the contract; contract tests WA-21–WA-23 added.

## Files it may touch

`docs/shared/contracts/crm-write-api.md`, this ticket.

## Next tickets this unblocks

The Smart Invoice staff flow; the CRM build of the two endpoints. The CRM data model's `relation` *Read* line should name this staff list in its next CRM ticket.
