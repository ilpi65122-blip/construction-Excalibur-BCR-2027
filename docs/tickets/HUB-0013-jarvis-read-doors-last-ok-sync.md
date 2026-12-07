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

# HUB-0013 — jarvis-read-doors: C1 `lastOkSyncAt`

## Expected behaviour

A reader of the website door can tell how long the showcase feed has been failing.

## Actual behaviour

Found by the JARVIS review JV-0021 (finding for the hub): `showcaseFeed.lastSyncAt` moves on every attempt, failed ones too, so the time of the last good sync is lost.

## Acceptance criteria

- [x] C1 `showcaseFeed.lastOkSyncAt`: last attempt that ended `ok` or `notModified`; optional, absent until the first one.
- [x] `lastSyncAt` described as the last attempt.
- [x] Revision v1 rev. 2 recorded; compatible (new optional field, C4).
- [x] Website side served in the same PR (WEB-0014).

## Files it may touch

docs/shared/contracts/jarvis-read-doors.md
