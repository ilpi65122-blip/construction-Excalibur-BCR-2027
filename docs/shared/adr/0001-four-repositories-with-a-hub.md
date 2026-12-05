---
owner: Geo
home: hub repo · docs/shared/adr (synced to every repo)
readers: AI → AI, AI → human
shape: templates/adr.md
gate: human sign-off
---

# ADR-0001 — Four projects in four repositories, with a hub for what they share

## Status

Accepted — 5 December 2026 (Geo created the four repositories). Replaces the first proposal of the same day (one repository with four folders).

## Context

Geo wants four separate, connected projects and created one GitHub repository for each:

| Project | Repository | Local folder (sibling clones) |
|---|---|---|
| 01 Website + **hub** | `ilpi65122-blip/construction-Excalibur-BCR-2027` | `C:\Users\Mire Link\construction-Excalibur-BCR-2027` |
| 02 CRM | `ilpi65122-blip/construction-Exc-BCR-CRM` | `C:\Users\Mire Link\construction-Exc-BCR-CRM` |
| 03 Smart Invoice | `ilpi65122-blip/construction-Exc-BCR-SmartSys-Inv` | `C:\Users\Mire Link\construction-Exc-BCR-SmartSys-Inv` |
| 04 JARVIS | `ilpi65122-blip/construction-Exc-BCR-JARVIS` | `C:\Users\Mire Link\construction-Exc-BCR-JARVIS` |

They still share one business, one glossary, one standard, one set of templates and agents, and four contracts. Copies drift unless one place is the source.

## Decision

- The website repository is also the **hub**. It is the only place where the shared files are edited: `docs/shared/` (BLUEPRINT, STANDARD, company brief, glossary, sources, cross-project ADRs, contracts), `templates/`, `.claude/agents/`, `.github/`.
- `scripts/sync-shared.ps1` in the hub copies those files into the sibling clones and writes `docs/shared/SYNCED-FROM.md` with the hub commit. In the other repos they are **read-only copies**; a change starts as a hub ticket.
- Every repo has the same layout and its own `CLAUDE.md`, which imports `docs/shared/BLUEPRINT.md` and `docs/shared/STANDARD.md` and adds what is specific to that repo.
- Repo-local decisions live in that repo's `docs/adr/` (numbered `CRM-0001`, `SI-0001`, `JV-0001`, `WEB-0001`). Cross-project decisions live in the hub's `docs/shared/adr/`.
- No code is shared between repos. Projects talk only through the contracts; types are generated from the contract files.

## Alternatives

1. **One repository with four folders** (first proposal): one PR can change a contract and both sides, but Geo chose separate repositories.
2. **A fifth "harness" repository**: cleanest split, but one more repo to keep in sync for little gain at this size.
3. **Git submodules for the shared files**: no copying, but submodules confuse agents and humans; plain synced copies are easier to read.

## Consequences

- A contract change needs a hub PR first, then one PR per affected repo; each PR says which hub commit it was synced from.
- The sync is a visible commit (`chore(harness): sync shared files from hub <sha>`), so drift shows in `git log`.
- Each repo deploys on its own (ADR-0002) and can fail without taking the others down.
