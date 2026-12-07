---
owner: Geo
home: construction-Excalibur-BCR-2027 · docs/tickets
readers: AI → AI
shape: templates/ticket.md
gate: human sign-off
status: done
labels: [project:hub, type:spec]
depends_on: [HUB-0009, CRM-0036]
---

# HUB-0010 — crm-write-api: corrections, voucher order, vatRule, meaning of sent

## Expected behaviour

The bot can tell correction records apart, cannot edit them, sees earlier corrections of a record, and both sides agree on voucher states and VAT rule values.

## Actual behaviour

Found by the Smart Invoice thread against the real CRM door: corrections were unmarked and editable through §3; earlier corrections were invisible, so a second correction could be computed against the wrong number; voucher confirm after `sent` was unclear; `vatRule` values and the meaning of `sent` were not written down. The CRM thread chose the fixes (CRM-0036).

## Acceptance criteria

- [x] Timesheet read marks corrections with `correctsId`; flags ignore them; `409 isCorrection` with the check order 404 → isCorrection → weekNotOpen.
- [x] `GET /corrections?correctsId=` with `original`, `total` and items; the bot sends the difference against `total`.
- [x] Voucher confirm from `draft` or `sent`; `/sent` after confirm keeps `confirmed`; `sent` = delivered to the freelancer (or contractor), never a staff preview.
- [x] `vatRule` values `standard21`, `reverseCharge`, `zero` listed.
- [x] Additive revision v1 rev. 3 recorded; tests WA-24–27.

## Files it may touch

`docs/shared/contracts/crm-write-api.md`, this ticket.

## Next tickets this unblocks

Smart Invoice corrections and voucher flow against the CRM-0036 door; sync of the contract to the three sibling repos.
