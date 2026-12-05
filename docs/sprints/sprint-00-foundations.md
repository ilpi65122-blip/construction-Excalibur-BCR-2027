---
owner: Geo
home: repo
readers: AI → AI, AI → human
shape: templates/sprint.md
gate: human sign-off
status: draft
---

# Sprint 00 — Foundations (design before decomposition)

## Goal
Pin the domain, the stack decisions and the four contracts, so the four projects can then be built in parallel.

## Build order
| Wave | Ticket | Project | Depends on | Runs in parallel with |
|---|---|---|---|---|
| 1 | 0001 Glossary sign-off + CRM data model spec | crm | — | — |
| 2 | 0002 ADR: CRM stack and repo tooling (workspaces, CI path filters) | crm / harness | 0001 | 0003, 0004 |
| 2 | 0003 Website design spec (sections, assets list, motion budget, fallbacks) | website | brief signed | 0002, 0004 |
| 2 | 0004 ADR: WhatsApp provider + model provider | smart-invoice / jarvis | — | 0002, 0003 |
| 3 | 0005 Contract `crm-write-api.md` v1 | contracts | 0001 | 0006, 0007, 0008 |
| 3 | 0006 Contract `jarvis-read-doors.md` v1 | contracts | 0001 | 0005, 0007, 0008 |
| 3 | 0007 Contract `crm-lead-intake.md` v1 | contracts | 0001 | 0005, 0006, 0008 |
| 3 | 0008 Contract `website-showcase-feed.md` v1 | contracts | 0001 | 0005, 0006, 0007 |
| 3 | 0009 JARVIS signal spec (formulas, thresholds, synthetic test set) | jarvis | 0001 | 0005–0008 |

After sprint 00, each project gets its own build sprint; Website and CRM can start together, Smart Invoice after the write API exists, JARVIS after the read doors exist.

## Done / dropped
| Ticket | Outcome | Reason |
|---|---|---|
