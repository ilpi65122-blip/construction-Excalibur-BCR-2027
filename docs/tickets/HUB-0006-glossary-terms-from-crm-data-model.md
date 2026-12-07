---
owner: Geo
home: construction-Excalibur-BCR-2027 · docs/tickets (mirror of the GitHub Issue once created)
readers: AI → AI
shape: templates/ticket.md
gate: human sign-off
labels: [project:hub, type:docs, phase:plan]
depends_on: [CRM-0001]
---

# HUB-0006 — Add the CRM data model's terms to the glossary

## Expected behaviour

`docs/shared/glossary.md` contains every code name used by `specs/data-model.md` in construction-Exc-BCR-CRM (CRM-0001), so the "vice versa" half of CRM-0001's first acceptance criterion holds. The glossary is marked signed.

## Actual behaviour

The data model spec lists 20 names under "Glossary additions needed" that the glossary does not have.

## Reproduction

Compare the spec's "Glossary additions needed" table with `docs/shared/glossary.md`.

## Acceptance criteria

- [x] All 20 terms from the spec's table are in the glossary, with the same meaning and code name.
- [x] No existing term changed.
- [x] Front matter `status: signed` (Geo approved the data model and the glossary additions on 7 December 2026).

## Files it may touch

`docs/shared/glossary.md`, this ticket, `CHANGELOG.md`.

## Next tickets this unblocks

Sync of shared files to the three sibling repos (`scripts/sync-shared.ps1`), then HUB-0002…0005 (contracts) and CRM-0002.
