---
owner: Geo
home: repo (mirror of GitHub Issue once created)
readers: AI → AI
shape: templates/ticket.md
gate: human sign-off
labels: [project:crm, type:spec, phase:plan]
depends_on: []
---

# 0001 — Pin the domain: glossary sign-off and CRM data model spec

Design before decomposition: nothing else is cut until this lands.

## Expected behaviour

- `docs/glossary.md` is reviewed and signed by Geo (terms, Dutch/English names, code names).
- `projects/02-crm/specs/data-model.md` (from `templates/spec.md`) defines every entity in the glossary with fields, types, units, required/optional, relations, and which project may read or write it.
- The money formulas in `docs/brief.md` are restated in the spec with one worked example on synthetic numbers (one project, two freelancers, two activities — one per m², one per hour — over two ISO weeks), showing revenue, cost, margin, CPI, SPI and unbilled work.
- Week states (open → submitted → approved → invoiced → locked) and the correction rule are specified.

## Actual behaviour

No data model exists. The CRM, Smart Invoice and JARVIS cannot be specified without it.

## Reproduction

n/a (new work).

## Acceptance criteria

- [ ] Every glossary term with a code name appears in the data model, and vice versa.
- [ ] The worked example's numbers add up (checked by the reviewer by hand).
- [ ] Each entity names its owner project and the contracts that expose it.
- [ ] Open questions are listed at the end, not guessed.
- [ ] Geo signs the spec (front matter `status: signed`).

## Files it may touch

`docs/glossary.md`, `projects/02-crm/specs/data-model.md`, `docs/brief.md` (formulas only).

## Next tickets this unblocks

CRM ADR (stack), the four contracts, CRM schema/migrations, Smart Invoice parser spec, JARVIS signal spec.
