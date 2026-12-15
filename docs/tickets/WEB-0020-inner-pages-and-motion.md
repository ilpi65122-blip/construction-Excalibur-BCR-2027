# WEB-0020 Inner pages, richer trade panels and site-wide motion

Status: built, waiting for Geo's review (2026-12-15).

Geo, 15 Dec 2026, after WEB-0019: the other tabs (Projects, Contractors, Freelancers, About, Contact) still looked old; the trade sections (Drywall, Ceilings, Insulation, Finishing) were "too basic"; the whole site needed more movement and features that attract clients and convince them we are good.

## What changed
- **Site-wide motion** (`src/scripts/motion.ts`, `src/styles/motion.css`, loaded by `Base.astro`): scroll reveals and staggered cards, line drawings that draw themselves (`Blueprint draw`), gold scroll-progress line, magnetic pill buttons, pointer spotlight and tilt on cards, endless word band (`Marquee.astro`), scroll-lit statement. Only under `html.motion` (full and lite tiers); the static tier shows final states. Text never changes, only opacity/transform (R-T2). A 5 s CSS failsafe shows anything a failed script left hidden.
- **Inner pages** (`ContentPage.astro`, `PageHero.astro`, `src/styles/pages.css`, `src/scripts/pages.ts`): dark hero with word-by-word title and slow image zoom on Projects, Contractors, Freelancers, About, Contact; floating header there too.
  - Contractors: service cards with images, per m² / per hour cards, an example productiebon (quantities only, no money, marked "Example"), 5-step "How a job runs", form card.
  - Freelancers: four reasons, the weekly pay cycle, trades with drawings, form card.
  - About: scroll-lit statement, A-B-C model, three values, languages.
  - Projects: while there are no showcases, a street scrubber (move across the image or use the slider) through the five time-lapse stills.
  - Contact: contact cards, "What happens next", form card.
  - Privacy and Imprint stay plain.
- **Home S10 trades**: full-screen chapters that stack (each sinks and dims under the next on wide screens), title fills from outline as it arrives, number 01/04, three scope points, image card with the drawing on a floating card, link to Contractors. New "Why contractors work with us" section (six promises) before the closing call; word band of services before the trades.
- 91 new keys in en/nl/pl.

## Copy to check (Geo)
All new claims are taken from the existing brief and copy (team leader, weekly productiebon, per m² / per hour, self-billing, EN/NL/PL crews, across NL, answer within one working day). The trade scope points and "checked before handover" are drafts for Geo to confirm.

## Acceptance criteria
- [x] Inner pages redesigned; trades richer; motion on every page in full/lite, none in static
- [x] en/nl/pl keys complete (i18n test)
- [x] unit tests, typecheck, lint (src), build pass
- [x] Screenshots at 1440 and 375 px checked (Edge; no page errors, no horizontal overflow)
- [ ] e2e not run on this PC: Playwright's own browser is not installed here
