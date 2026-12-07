---
owner: Geo
home: repo
readers: AI → AI, AI → human
shape: templates/brief.md
gate: human sign-off
status: signed — Geo, 7 Dec 2026 (with WEB-0001)
---

# 01 Website — brief

## Goal

A public presentation portal that makes Excalibur BCR look like a serious, modern construction team leader, wins trust from big contractors, attracts good freelancers, and turns visitors into leads in the CRM.

## Reference and what we take from it

The reference is a construction-company site ("VIGA Construction Group") shown in a TikTok by `@webloved` (video 7712937739099835670), watched in full on 5 December 2026. We take the **section order, the scroll techniques and the feel**, never the name, logo, photos, text, livery or code. Everything visible is Excalibur BCR's own.

### What the reference shows, in scroll order

| # | Reference section (observed) | Technique (from the creator's caption) | Excalibur BCR version |
|---|---|---|---|
| 1 | White hero, big black wordmark, a tower crane; the "I" of the name is a steel I-beam the crane lifts out of the word | Logo letter as a real object; hook follows scroll: cable length = lerp(short, long, p), swing = sin(t·2)·0.03 | **EXCALIBUR BCR** wordmark; the "I" lifted as a beam (or, if the logo brief prefers, as a sword blade). Same crane mechanic. |
| 2 | Split screen: 3D truck on top, a horizontal band of services below ("STRUCTURES · CONCRETE · CIVIL") | Bottom track translateX = −p·(track width − 100vw); wheel rotation = distance ÷ radius | Our services band: **Drywall & metal stud · Ceilings · Insulation · Finishing · Team staffing** (final list from Geo) |
| 3 | Camera goes behind the truck, container doors open, fly through into darkness | Doors open 110°, swap to next section while dark | Portal into "How we work" |
| 4 | Build time-lapse: same street from one angle, crane, structure rising | 5+ images of the same view crossfaded with scroll | Placeholder renders now; real Excalibur site photos later |
| 5 | Finished tower with a large day counter ("640") and phase ticks | day = round(1 + p·639); 4 phases ticked at fixed days | Counter and phases from a real showcase project (CRM feed) |
| 6 | Tower at dusk; floors light up on hover ("Level 07") | 15 invisible strips over the tower; hover glows, click steps inside | Floor/zone picker leading to showcase pages |
| 7 | Inside a floor: unfinished interior → finished interior with a worker in hi-vis | Crossfade unfinished → finished | "Before / after" of our work (drywall, ceilings, finishing) — directly shows what Excalibur does |
| 8 | Dark/orange section "OWN FLEET. OWN CREWS." with the branded truck | Bold type block | **"Own team leaders. Own crews."** — the team-leader model: contractor → Excalibur → freelancers |
| 9 | Orange full-bleed panels (e.g. a material word) | Big typographic panels between sections | Panels for our trades |
| 10 | Closing CTA "Got something heavy to raise?" with the crane hook | Hook returns as the CTA element | Our own CTA line → **Request a quote** (lead into the CRM) and **Work with us** (freelancer sign-up) |

Look: white and near-black type, one strong accent colour (the reference uses construction orange), dusk-blue 3D scenes. Our accent colour comes from the logo brief; until then use a neutral placeholder token.

Plus the plain pages every company site needs: About, For contractors, For freelancers, Contact, Privacy, Imprint (KvK, BTW).

## No logo and no photos yet (Geo, 5 December 2026)

- Build with **clearly marked placeholders**: a temporary wordmark set in the chosen typeface, `PLACEHOLDER` labelled renders, and a single colour token for the accent. Placeholders live in `assets/placeholder/` and a test fails the production build if any placeholder is still referenced.
- The design ticket includes a **logo brief** (wordmark EXCALIBUR BCR, the "I" that becomes an object, accent colour, works in one colour on a truck and on invoices).
- Time-lapse, before/after and showcase imagery: 3D renders or generated images marked as illustrations until real site photos exist. Never present a generated image as a real Excalibur project.

## Languages

English (default), Dutch, Polish — `/en/`, `/nl/`, `/pl/` with a switcher and `hreflang` (ADR-0003).

## Behaviour that matters

- Works on a phone first; reduced-motion and low-power fallback (static images, no WebGL) with the same content.
- First content visible in under 2.5 s on 4G; 3D assets lazy-loaded.
- Showcases are **published from the CRM** only after JARVIS proposes and Geo approves (contract `docs/shared/contracts/website-showcase-feed.md`).
- Contact and freelancer forms post to the CRM lead endpoint (contract `docs/shared/contracts/crm-lead-intake.md`); no lead data stored on the website server.

## Stack (proposed, ADR before code)

Vite + TypeScript, Three.js for the 3D scenes, GSAP ScrollTrigger for scroll timing, static build served by nginx on the Excalibur VPS at `www.excalibur-bcr.nl` (ADR-0002, ADR-0004). Content in Markdown/JSON per language in the repo; showcases from the feed.

## Needs from Geo

The final list of services, company details for the imprint, approval of the logo brief, and later real site photos (5+ from one angle for the time-lapse) and 2–4 projects that may be published.
