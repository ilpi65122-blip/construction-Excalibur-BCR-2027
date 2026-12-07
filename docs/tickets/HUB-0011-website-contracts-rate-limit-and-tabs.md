---
owner: Geo
home: construction-Excalibur-BCR-2027 · docs/tickets
readers: AI → AI
shape: templates/ticket.md
gate: human sign-off
status: done
labels: [project:hub, type:spec]
depends_on: [HUB-0004, HUB-0005, CRM-0045]
---

# HUB-0011 — Website contracts: rate limit per scope, tabs, ETag precision

## Expected behaviour

`crm-lead-intake` and `website-showcase-feed` say exactly what the CRM website door does.

## Actual behaviour

Found by running the website against the real CRM door: the contracts said 30 requests per minute per token (the CRM counts per token and scope, and does not count image downloads), refused tabs in lead fields (the CRM accepts them), and did not say how `updatedAt` precision relates to the feed ETag.

## Acceptance criteria

- [x] Both contracts: 30 a minute per token and per scope; image downloads uncounted but token-checked.
- [x] Lead intake: control characters other than line breaks and tabs are refused.
- [x] Showcase feed: `updatedAt` whole seconds, ETag from exact times.
- [x] Additive revisions recorded (v1 rev. 1 in each); checked against CRM `src/api/website/door.ts` (CRM PR 16).

## Files it may touch

`docs/shared/contracts/crm-lead-intake.md`, `docs/shared/contracts/website-showcase-feed.md`, this ticket.

## Next tickets this unblocks

Sync of both contracts to the sibling repos; website site-service tests use the per-scope limit.
