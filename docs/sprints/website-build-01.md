---
owner: Geo
home: construction-Excalibur-BCR-2027 · docs/sprints
readers: AI → AI, AI → human
shape: templates/sprint.md
gate: human sign-off
status: built — waiting for Geo's look; going live is a separate decision
---

# Website build 01 — from signed spec to a working site (not live)

Source: `specs/website-design.md` (signed 7 Dec 2026), `docs/adr/WEB-0002-tech-stack.md`, contracts `crm-lead-intake`, `website-showcase-feed`, `jarvis-read-doors` §C. Geo (7 Dec 2026): no waiting between steps, one bundled PR per milestone.

| Ticket | What | Acceptance (checked by) | Status |
|---|---|---|---|
| WEB-0005 | Scaffold: Astro 7 static, TypeScript, routes and translated slugs, `en/nl/pl` locale files, tier picker, placeholder guard, lint/format, test runners | missing key fails tests (`tests/unit/i18n.test.ts`); `npm run build:production` fails with any placeholder (`tests/unit/placeholders.test.ts`, and run by hand: exit 1) | done |
| WEB-0006 | Pages: About, Contractors, Freelancers, Projects (+ showcase pages), Contact, Privacy, Imprint; header, footer, language switch, hreflang, sitemap, final logo and icons | every page in 3 languages answers 200 with 4 hreflang links (`tests/e2e/site.spec.ts`) | done |
| WEB-0007 | Home scroll story S1–S10, static and lite tiers, footer "Reduce motion" switch, placeholder illustrations `PH-*` | same text in static and moving tiers (R-T2 e2e); story maths per brief (`tests/unit/story.test.ts`); keyboard reaches every floor | done |
| WEB-0008 | Full tier: Three.js crane scene for S1, loaded after first paint, drops to lite after > 5 slow frames | tier rules (`tests/unit/tier.test.ts`); 3D seen rendering in headless Chromium, then dropping to lite on its slow software GPU as R-M1 requires | done (S2 3D van and S3 fly-through added in WEB-0010) |
| WEB-0009 | Site service (`service/`, Fastify): `POST /api/forms/{quote,freelancer}` → CRM with retries and spam rules, showcase feed sync with sha256 checks, JARVIS door C1–C3; nginx and systemd drafts in `deploy/` | contract cases LI-01…08, SF-02/05/06/07/08, JR-01/02/09 (`tests/service/`) | done |

## Not done here (needs Geo or later tickets)

- Going live (Geo): VPS, company details, real photos, native nl/pl check, trademark check — see `deploy/README.md`.
- ~~WEB-0010: S2 van and S3 doors in 3D (full tier)~~ done 7 Dec 2026, with WEB-0015 (S4 step line).
- Cookie-free visitor counter (decision P4): GoatCounter, self-hosted (picked in WEB-0016); install on the VPS with the go-live.
- Lighthouse budget run (R-P1) on a real phone profile once the site is on the VPS.
