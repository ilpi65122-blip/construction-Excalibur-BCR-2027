---
owner: Geo
home: hub repo · docs/shared (synced to every repo)
readers: AI → AI, AI → human
shape: templates/adr.md
gate: human sign-off
---

# ADR-0003 — English first, Dutch second, Polish third

## Status

Accepted — 5 December 2026 (Geo's decision).

## Context

Excalibur BCR works in the Netherlands for Dutch contractors with freelancers who are often Polish. Geo chose English as the main language, Dutch second, Polish third.

## Decision

- All four projects ship in **en**, **nl**, **pl**. English is the default and the fallback.
- Code, keys, glossary code names, specs and tickets are in English. Translations live in `locales/<lang>.json` per project; a missing key fails the test suite.
- Website: language switcher, `/en/`, `/nl/`, `/pl/` paths, `hreflang` tags.
- CRM: language per user. Documents (invoice, productiebon, timesheet) use the **recipient's** language; Dutch legal wording on documents for Dutch contractors.
- Smart Invoice bot: replies in the language of the sender's last message, falling back to the language set on their profile.
- JARVIS: reports in Geo's chosen language (English by default).
- Model-written text is checked by a person before it is published on the website.

## Alternatives

Dutch first (most contractors are Dutch), or adding Romanian. Rejected by Geo's choice; adding a language later is one locale file per project.

## Consequences

Every user-facing ticket has an acceptance criterion "text present in en, nl, pl". Translation review of nl and pl website copy is a task for Geo or a native speaker before launch.
