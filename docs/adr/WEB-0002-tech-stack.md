---
owner: Geo
home: construction-Excalibur-BCR-2027 · docs/adr
readers: AI → AI, AI → human
shape: templates/adr.md
gate: human sign-off
status: accepted
ticket: WEB-0002
---

# WEB-0002 — Website stack: Astro static site, Three.js and GSAP for the scroll story

## Status

Accepted — 7 December 2026. Routine technical choice with no new cost (Geo, 7 Dec 2026: no waiting between steps; stops only for money, VAT, design and going live). Versions checked on npm the same day.

## Context

`specs/website-design.md` (signed) needs: 8 page types × 3 languages with translated slugs and `hreflang`; content in Markdown/JSON; showcases copied from `website-showcase-feed/v1` at build time; a home page with a scroll-driven 3D story in three tiers (full / lite / static); ≤ 150 KB gzip JS on first load; the site served as static files by nginx on the VPS (ADR-0002) at `www.excalibur-bcr.nl` (ADR-0004). The contracts (hub PR #3: `crm-lead-intake.md`, `website-showcase-feed.md`, `jarvis-read-doors.md` §C) add a small **site service** at `/api/`, because the CRM token can never sit in a browser. `BRIEF.md` proposed "Vite + TypeScript, Three.js, GSAP ScrollTrigger".

## Decision

| Need | Choice | Why |
|---|---|---|
| Site generator | **Astro 7, static output** (`output: 'static'`) | Builds plain HTML per page and language; sends no JavaScript unless a section asks for it; uses Vite underneath, so the brief's Vite choice stays true. Built-in i18n routing for `/en/ /nl/ /pl/`. |
| Language | TypeScript 7, strict | Same as the other repos. |
| 3D | **Three.js 0.187**, glTF models (Draco/Meshopt compressed) | Loaded only in the full tier, after first paint (R-P1). |
| Scroll timing | **GSAP 3.15 + ScrollTrigger** | Free for commercial use under GSAP's standard licence; scroll stays native (R-M1: no scroll hijacking, so no smooth-scroll library). |
| Lite tier | SVG + CSS, small GSAP timelines, no WebGL | R-T1. |
| Content | `content/` Markdown + JSON per language (Astro content collections, schema-checked); `locales/{en,nl,pl}.json` | A missing key fails the build (R-L1). |
| Site service | **One small Node 24 + TypeScript process, Fastify 5**, in `service/` of this repo, behind nginx at `https://www.excalibur-bcr.nl/api/`, own system user, systemd unit, port bound to localhost | Holds `CRM_TOKEN_WEBSITE` in its env; keeps nothing (no database, no file, no form contents in logs). Fastify matches the owner's working CRM (`docs/shared/sources.md`). |
| Forms | Small client script → `POST /api/forms/quote`, `/api/forms/freelancer` (same origin) → site service checks, filters spam, relays to `crm-lead-intake/v1` with an `Idempotency-Key`; e-mail fallback in the browser | R-F1, R-F2, contract obligations. |
| Showcases | Site service syncs `website-showcase-feed/v1` nightly and on demand, writes the last good copy to `content/showcases/`, triggers `astro build` | R-S1: site keeps working when the CRM is down. Day counter numbers are hand-entered content (not in the feed). |
| JARVIS door | Site service serves `/api/v1/jarvis/` (`jarvis-read-doors/v1` §C) with `WEB_TOKEN_JARVIS` | Counts only, no visitor data. |
| Fonts | Self-hosted via `@fontsource` (family fixed by the logo) | R-PR1: no Google Fonts calls. |
| Visitor counter | Cookie-free, self-hosted on the VPS (Umami or GoatCounter, picked in its own ticket) | Decision P4. |
| Tests | Vitest (unit: tier picker, i18n keys, placeholder guard; site service: form mapping, spam rules, idempotency, CRM-down path, contract tests), Playwright (E2E + screenshots 375/1440 px × 3 tiers, R-V1), Lighthouse CI (R-P1) | Same tools as the CRM ADR. |
| Lint/format | ESLint + Prettier | Same as the CRM. |
| CI | GitHub Actions: lint, typecheck, test, build, Playwright, Lighthouse on every PR | Checks before a PR leaves draft (CLAUDE.md). |
| Deploy | `npm run build` → rsync `dist/` and the built `service/` over SSH to the VPS; nginx serves the files and proxies `/api/` to the site service; nightly feed sync + rebuild | ADR-0002; CLI over MCP (rule 8). |

Node 24 LTS. Pin exact versions in `package-lock.json`.

## Alternatives

1. **Plain Vite multi-page app** (the brief's wording): works, but language routing, `hreflang`, sitemaps and content schemas would be hand-written. Astro gives them and still is Vite.
2. **Next.js / Nuxt**: would cover pages and `/api/` in one framework, but renders pages on a server and ships more JS on every page; our pages stay static and only the three small jobs need a process.
3a. **Browser posts straight to the CRM**: no site service, but the CRM token would be public. Rejected (contracts README rule 1).
3. **React Three Fiber**: pleasant, but adds React (~45 KB gzip) to the first load for no visitor benefit.
4. **Lenis or another smooth-scroll library**: rejected by R-M1 (native scroll only).
5. **A site builder (Webflow, Framer, Hostinger builder)**: monthly cost, and the 3D crane story and the CRM forms would fight the builder.

## Consequences

- The website build sprint uses `src/pages/[lang]/…` with Astro i18n; each scroll section is one component with three tier versions.
- The placeholder guard (R-PH1) is a build step: the production build fails if any page references `assets/placeholder/`.
- The website runs one small Node process (the site service) next to nginx; if it is down, pages still load and forms show the e-mail fallback (R-F2).
- If GSAP's licence terms change, ScrollTrigger can be replaced by native scroll-driven animations (CSS `animation-timeline`) section by section.

## Amendment (proposed, WEB-0022, 15 Dec 2026)

Three.js is removed. Geo rejected the look of the 3D scenes; the scroll story now uses layered photos, CSS transforms and a 2D canvas. Astro, GSAP and the three tiers stay. Waiting for Geo's sign-off with the PR.
