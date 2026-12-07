---
owner: Geo
home: construction-Excalibur-BCR-2027 · docs/tickets
readers: AI → AI
shape: templates/ticket.md
gate: human sign-off
labels: [project:website, type:spec, phase:plan]
depends_on: [website brief signed — signed together with this spec, Geo 7 Dec 2026]
---

# WEB-0001 — Website design spec and logo brief

## Expected behaviour

- `specs/website-design.md` (from `templates/spec.md`) fixes the pages, the scroll sections in order, what each placeholder is, the motion budget and the fallbacks, so the website build sprint can be cut without asking Geo again.
- `specs/logo-brief.md` gives a designer (human or AI) everything needed to make the logo: wordmark, the "I" as an object, accent colour, one-colour use, file list.
- Geo signs `BRIEF.md`, the spec and the logo brief in one go (Geo, 7 Dec 2026: no waiting between steps).

## Actual behaviour

Only `BRIEF.md` exists (draft). No section-level spec, no logo brief.

## Reproduction

n/a (new work).

## Acceptance criteria

- [x] Every section of the brief's reference table appears in the spec with its behaviour, its placeholder and its fallback.
- [x] Motion budget and performance budget are numbers, each testable.
- [x] Every placeholder is listed with its id and what replaces it.
- [x] The site works with the CRM down (showcases and forms have a stated fallback).
- [x] Nothing in the spec copies the VIGA reference's name, logo, photos, text, livery or code.
- [x] Questions for Geo are listed with a recommended answer; none is guessed silently.
- [x] Geo signs (front matter `status: signed` on `BRIEF.md`, `specs/website-design.md`, `specs/logo-brief.md`).

## Files it may touch

`BRIEF.md` (status only), `specs/website-design.md`, `specs/logo-brief.md`, this ticket.

## Next tickets this unblocks

WEB ADR (stack), website build sprint (prototype → tests → build), logo design.
