# 01 Website + hub — Excalibur BCR

@docs/shared/BLUEPRINT.md
@docs/shared/STANDARD.md

## This repository

`construction-Excalibur-BCR-2027` holds two things (ADR-0001):

1. **The public website** of Excalibur BCR, served at `www.excalibur-bcr.nl` (ADR-0004). Brief: [`BRIEF.md`](BRIEF.md).
2. **The hub**: the only place where shared files are edited — `docs/shared/` (BLUEPRINT, STANDARD, company brief, glossary, sources, cross-project ADRs, contracts), `templates/`, `.claude/agents/`, `.github/`. `scripts/sync-shared.ps1` copies them to the sibling repos.

Status on 7 December 2026: the website is built but **not live** (`docs/sprints/website-build-01.md`). Code: `src/` (Astro static site), `service/` (site service at `/api/`), `locales/`, `content/`, `tests/`, `deploy/`. Commands: `npm run dev`, `npm test`, `npm run e2e`, `npm run typecheck`, `npm run lint`, `npm run build:production` (fails while placeholders remain), `node scripts/visual-check.mjs`.

## Website rules

- **Owns**: page content and published showcase copies. Depends on the CRM's lead intake and showcase feed (contracts). The site must work with static content when the CRM is down.
- **Drive**: domain → prototype → test → spec → build → review → E2E → **visual check** (screenshots at 375 px and 1440 px, reduced-motion on).
- **Never** copy the VIGA reference's name, logo, photos, text, livery or code. Placeholders are marked `PLACEHOLDER`; a test fails the production build while any is referenced.
- **Languages**: `/en/` (default), `/nl/`, `/pl/` (ADR-0003). A missing translation key fails the tests.
- **Repo-local ADRs**: `docs/adr/WEB-NNNN-*.md`. Tickets: `WEB-NNNN`.

## Hub rules

- A change to anything in `docs/shared/`, `templates/`, `.claude/agents/` or `.github/` is its own ticket (`HUB-NNNN`) and PR here first.
- After it lands, run `scripts/sync-shared.ps1` and open one `chore(harness): sync shared files from hub <sha>` PR in each sibling repo.
- Never edit the synced copies in the other repos.

## Checks before a PR leaves draft

`npm test`, `npm run typecheck`, `npm run lint` (once code exists), the visual check, and for hub changes: every link in `docs/shared/` resolves.

## Reading order for a new session

This file (with its two imports) → `BRIEF.md` → `docs/shared/company-brief.md`, `docs/shared/glossary.md` → `docs/shared/contracts/` if the ticket touches another project → the ticket.
