---
owner: Geo
home: repo
readers: AI → AI, AI → human
shape: templates/brief.md
gate: human sign-off
status: draft
---

# 01 Website — brief

## Goal

A public presentation portal that makes Excalibur BCR look like a serious, modern construction team leader, wins trust from big contractors, attracts good freelancers, and turns visitors into leads in the CRM.

## Reference and what we take from it

The reference is a construction-company site ("VIGA") shown in a TikTok by `@webloved`. We take the **structure and the scroll techniques**, never the name, logo, photos, text or code. Everything visible is Excalibur BCR's own.

The creator lists eight techniques. Our version of each:

| # | Technique in the reference | Excalibur BCR version |
|---|---|---|
| 1 | One letter of the logo is a real object (the "I" is a steel beam a crane lifts out) | Hero: one letter of **EXCALIBUR** becomes an object — proposal: the "I" as a steel beam / sword-blade lifted from the name. Final choice in the design ticket. |
| 2 | Crane hook follows scroll: cable length = lerp(short, long, p), small swing sin(t·2)·0.03 | Same mechanic, our crane and colours |
| 3 | Split screen: 3D truck on top, content slides sideways below (translateX = −p·(track − 100vw)) | "Services" road: the truck drives past our services (drywall / metal-stud / ceilings / finishing / team staffing) |
| 4 | Wheel rotation = distance ÷ wheel radius | Same, so the motion looks real |
| 5 | Portal: camera behind the truck, doors open 110°, fly through the container, swap section while dark | Transition into "How we work": the team-leader model (contractor → Excalibur → freelancers) |
| 6 | Build time-lapse: 5+ photos of the same street, crossfaded by scroll | Showcase of a real Excalibur project (Geo supplies 5+ photos from one angle) |
| 7 | Day counter 001→640 with 4 phases ticked | Project timeline counter for a showcase (days and phases from the CRM) |
| 8 | Floor picker: invisible strips over a tower, hover glows "Level 07", click to step in | Project picker: hover a floor/zone, click to open a showcase page |

Plus the plain sections every company site needs: About, For contractors (why hire us, references), For freelancers (join the team → lead in CRM), Contact / request a quote (→ lead in CRM), Privacy, Imprint (KvK, BTW).

## Behaviour that matters

- Works on a phone first; reduced-motion and low-power fallback (static images, no WebGL) with the same content.
- First content visible in under 2.5 s on 4G; 3D assets lazy-loaded.
- Showcases are **published from the CRM** only after JARVIS proposes and Geo approves (contract `docs/contracts/website-showcase-feed.md`).
- Contact form posts to the CRM lead endpoint (contract `docs/contracts/crm-lead-intake.md`); no lead data stored on the website server.
- Languages: open decision (NL + EN at least).

## Stack (proposed, ADR before code)

Vite + TypeScript, Three.js for the 3D scenes, GSAP ScrollTrigger for scroll timing, static build served from the VPS. No CMS at first: content in Markdown/JSON in the repo; showcases from the feed.

## Needs from Geo

Logo files, colours (if any), 5+ same-angle photos of one real site, 2–4 references/showcases that may be published, company details for the imprint, and screenshots or the live URL of the reference.
