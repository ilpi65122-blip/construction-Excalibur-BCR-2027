---
owner: Geo
home: construction-Excalibur-BCR-2027 · docs/tickets
readers: AI → AI
shape: templates/ticket.md
gate: human sign-off
status: done
labels: [project:hub, type:spec]
depends_on: [HUB-0002, HUB-0008]
---

# HUB-0009 — crm-write-api: value lists, field error codes, WA-09

## Expected behaviour

The contract names every fixed value that crosses the door, so both sides can generate the same types from it.

## Actual behaviour

Found by the Smart Invoice thread when running the bot against the real CRM door: the contract did not list the `unit` values or the field codes in `400 invalid`, and test WA-09 said the entry answer carries `flags` while §3 (followed by both sides) says the answer is the entry.

## Acceptance criteria

- [x] `unit` values `hour`, `m2`, `m1`, `piece` listed (CRM `src/api/routes/catalog.ts`, `src/db/types.ts`).
- [x] Field codes `required`, `invalidFormat`, `tooLarge`, `tooSmall`, `unknownField` listed with meaning (CRM `src/api/bot/door.ts`).
- [x] WA-09 matches §3; flags come from the timesheet read.
- [x] Additive revision recorded (v1 rev. 2); no field, endpoint or rule changed.

## Files it may touch

`docs/shared/contracts/crm-write-api.md`, this ticket.

## Next tickets this unblocks

Smart Invoice and CRM contract tests use the listed values; sync of the contract to the three sibling repos.
