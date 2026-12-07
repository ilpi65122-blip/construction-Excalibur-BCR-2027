---
owner: Geo
home: construction-Excalibur-BCR-2027 · docs/tickets
readers: AI → AI
shape: templates/ticket.md
gate: human sign-off
status: done
labels: [project:hub, type:spec]
depends_on: [HUB-0003, HUB-0012]
---

# HUB-0014 — jarvis-read-doors: A16 deletions (tombstones)

## Expected behaviour

JARVIS's copy of invoices, costs and payments matches the CRM within one run, also after a delete.

## Actual behaviour

Rule 6 said records on incremental lists are never hard-deleted, but the CRM hard-deletes invoice drafts (A9), costs (A10) and payments (A11, owner only). A deleted cost or payment stayed in JARVIS's copy until the nightly full read, so margin and cash signals could be wrong for up to a day (CRM build thread finding).

## Decision

Tombstone list A16 (`GET /deletions?updatedSince=`), as proposed. Alternatives weighed: (a) rely on the nightly full re-read: simplest, but signals stay wrong for up to a day; (b) soft-delete in the CRM: changes the data model and every CRM query, larger than the problem. A16 is additive and small on both sides.

## Acceptance criteria

- [x] A16 lists `entity` (`invoice`, `cost`, `payment`), `id`, `deletedAt`; incremental on `deletedAt` with the rule 6 overlap; kept ≥ 90 days.
- [x] Rule 6 names the three deletable kinds and points at A16.
- [x] Test JR-12; revision v1 rev. 3 recorded.

## Files it may touch

`docs/shared/contracts/jarvis-read-doors.md`, this ticket.

## Next tickets this unblocks

CRM: tombstone table written in the same transaction as each delete + A16 endpoint. JARVIS: read A16 each run and drop the ids.
