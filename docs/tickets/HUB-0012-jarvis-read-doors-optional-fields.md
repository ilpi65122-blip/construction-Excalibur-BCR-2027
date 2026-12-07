---
owner: Geo
home: construction-Excalibur-BCR-2027 · docs/tickets
readers: AI → AI
shape: templates/ticket.md
gate: human sign-off
status: done
labels: [project:hub, type:spec]
depends_on: [HUB-0003]
---

# HUB-0012 — jarvis-read-doors: optional fields on A9 and A12, resume overlap

## Expected behaviour

The contract says which read-door fields can be absent and how an incremental reader resumes safely.

## Actual behaviour

Found by the JARVIS thread reviewing the CRM's real read door (CRM agrees): A12 omits `activityId` for defects without an activity; A9 purchase invoice lines (CRM milestone 12) have no unit, quantity or rate; register `updatedAt` is stamped before commit, so a reader resuming exactly at the last seen time can miss a change.

## Acceptance criteria

- [x] A12 `activityId` (if set).
- [x] A9 line `unit`, `quantity`, `rateCents` (and the week/activity/freelancer keys) (if set), with the reason.
- [x] Rule 6: resume with an overlap (JARVIS: 5 minutes), de-duplicate by id.
- [x] Revision v1 rev. 1 recorded; checked against CRM `src/api/jarvis/routes.ts`.

## Files it may touch

`docs/shared/contracts/jarvis-read-doors.md`, this ticket.

## Next tickets this unblocks

JARVIS door client tolerates absent fields; sync to the sibling repos.
