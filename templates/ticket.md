---
owner: <human who signs off>
home: <repo | forge | project tool | git>
readers: <AI → AI | AI → human | human → AI | human → human>
shape: templates/ticket.md
gate: human sign-off
status: draft
labels: [project:<website|crm|smart-invoice|jarvis>, type:<feature|bug|spec|chore>]
depends_on: [<ticket ids>]
---

# NNNN — <title>

## Expected behaviour
## Actual behaviour
## Reproduction
## Acceptance criteria
- [ ] <checkable statement>

## Files it may touch
<paths; two parallel tickets never share a file>

## Next tickets this unblocks

<!-- Example: docs/tickets/CRM-0001-domain-glossary-and-data-model.md in the CRM repo -->
