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
| Wave | Ticket | Repo | Depends on | Runs in parallel with |
|---|---|---|---|---|
| 0 | HUB-0001 Seed the three sibling repos with the shared files and their briefs | hub | — | — |
| 1 | CRM-0001 Glossary sign-off + CRM data model spec | CRM | HUB-0001 | WEB-0001 |
| 1 | WEB-0001 Website design spec + logo brief (sections, placeholders, motion budget, fallbacks) | Website | brief signed | CRM-0001 |
| 2 | CRM-0002 ADR: CRM stack and tooling | CRM | CRM-0001 | HUB-0002…0005, JV-0001 |
| 2 | HUB-0002 Contract `crm-write-api.md` v1 | hub | CRM-0001 | CRM-0002, HUB-0003…0005, JV-0001 |
| 2 | HUB-0003 Contract `jarvis-read-doors.md` v1 | hub | CRM-0001 | as above |
| 2 | HUB-0004 Contract `crm-lead-intake.md` v1 | hub | CRM-0001 | as above |
| 2 | HUB-0005 Contract `website-showcase-feed.md` v1 | hub | CRM-0001 | as above |
| 2 | JV-0001 JARVIS signal spec (formulas, thresholds, synthetic test set) | JARVIS | CRM-0001 | as above |
| 3 | SI-0001 Parser spec + Telegram flow (WhatsApp behind a switch) | Smart Invoice | HUB-0002 | CRM build sprint |

After sprint 00, each repo gets its own build sprint: Website and CRM start together, Smart Invoice once the CRM write API exists, JARVIS once the read doors exist.

## Done / dropped (the cull is visible)
| Ticket | Outcome | Reason |
|---|---|---|
| ADR: WhatsApp + model provider | dropped as a ticket | Decided on 5 Dec 2026: Telegram first, WhatsApp when the number arrives; models in ADR-0005 |
| One-repo layout (old ADR-0001) | replaced | Geo created four repos; ADR-0001 rewritten |
