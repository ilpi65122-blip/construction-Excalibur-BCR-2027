---
owner: Geo
home: repo
readers: AI → AI, AI → human
shape: templates/adr.md
gate: human sign-off
---

# ADR-0001 — Four independent projects in one repository

## Status

Proposed — 5 December 2026. Waiting for Geo's sign-off.

## Context

Geo asked for four separate but connected projects (Website, CRM, Smart Invoice, JARVIS) and gave one repository. They share one business, one glossary, one harness (templates, agents, rules) and four contracts. They must deploy and fail independently: the website must stay up when the CRM is down; the bot must not break invoicing.

## Decision

- One repository with `projects/01-website`, `02-crm`, `03-smart-invoice`, `04-jarvis`, each with its own `package.json`, tests, `CLAUDE.md`, `BRIEF.md`, changelog and deploy.
- Shared at the root only: `CLAUDE.md`, `docs/` (brief, glossary, contracts, ADRs, tickets, reviews), `templates/`, `.claude/agents/`, `.github/`.
- No code imports across project folders. Shared types are generated from the contracts, not imported.
- Branch and ticket ids say which project they touch (`ticket/0012-crm-rate-agreements`, label `project:crm`).

## Alternatives

1. **Four repositories** — cleanest isolation, but the harness, glossary and contracts would be copied four times and drift.
2. **One application** with four modules — simpler to start, but one failure or deploy takes everything down, and it is not what was asked.

## Consequences

- One place for the harness and the contracts; a contract change and both sides' tests can land in one PR.
- CI must run only the affected project's checks (path filters).
- Splitting into four repos later is mechanical (`git subtree split` per folder).
