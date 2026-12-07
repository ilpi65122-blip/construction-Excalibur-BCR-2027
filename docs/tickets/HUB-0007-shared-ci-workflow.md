---
owner: Geo
home: construction-Excalibur-BCR-2027 · docs/tickets
readers: AI → AI
shape: templates/ticket.md
gate: human sign-off
status: done
labels: [project:hub, type:chore]
depends_on: []
---

# HUB-0007 — One shared CI workflow for every repo

## Expected behaviour

Every PR in the four repos runs typecheck, lint and tests on Node 24 with a throw-away PostgreSQL 18 (CRM-0002 stack), from one file `.github/workflows/ci.yml` kept in the hub and synced like the rest of `.github/`.

## Actual behaviour

No CI exists. `scripts/sync-shared.ps1` replaces `.github/` in each sibling repo, so a workflow written in a sibling repo would be wiped by the next sync.

## Acceptance criteria

- [x] `.github/workflows/ci.yml` runs `npm ci`, `npm run typecheck`, `npm run lint` (if present) and `npm test` on PRs and on `main`.
- [x] A repo without `package.json` (this hub today) passes with "nothing to check".
- [x] Read-only token permissions; no secrets used.

## Files it may touch

`.github/workflows/ci.yml`, this ticket.

## Next tickets this unblocks

The scaffold tickets in CRM, Smart Invoice (SI-0002) and JARVIS, which carry a copy of this file until the next sync.
