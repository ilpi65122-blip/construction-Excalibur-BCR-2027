# Changelog — 01 Website + hub

## Unreleased
- Inner pages rebuilt with full-screen heroes and moving sections, home trades as stacking full-screen chapters, site-wide scroll motion (WEB-0020); the 3D truck gets a real European cab, see-through windows, chrome grille, lights, guard rails and tyre tread (WEB-0021, replaces the first WEB-0021 truck from hub PR 25).
- Home page rebuilt after the reference video: 3D crane lifts the steel-beam I out of the name, split-screen truck road, door portal, 5-image street time-lapse with a 001–640 day counter, 15-floor picker that steps inside (WEB-0019).
- One-step VPS install for all four apps (`deploy/vps/`), tested with all four running together; site service rebuilds now work under the systemd sandbox and certificate renewals reach port 80 (HUB-0016).
- Time-lapse steps 2 and 4 get their own photoreal images; before/after shows its own room, finished, with a worker in hi-vis (WEB-0018).
- Photoreal look: generated photos (labelled Illustration) replace the drawings in the time-lapse, tower at dusk and before/after; the 3D crane and van get real lighting, reflections, shadows and painted-metal materials (WEB-0017).
- The code-built 3D van is final: its placeholder tag is gone from S2. Visitor counter picked: self-hosted GoatCounter, installed with the go-live (WEB-0016).
- Full tier: 3D van driving in S2 and the door fly-through in S3, one WebGL canvas on screen at a time (WEB-0010). S4 shows one step line instead of crossfading captions (WEB-0015).
- JARVIS website door review fixes: hashed token (C2), start-up checks of build fields, `lastOkSyncAt` in health (WEB-0014); contract jarvis-read-doors v1 rev. 2 (HUB-0013).
- JARVIS website door brought fully to contract: C5 errors with request id, 400 on unknown filters and bad dates, 404 on other paths, 60 a minute limit (WEB-0013).
- Showcase sync keys on the item's content, so a second CRM edit in the same second still reaches the site (WEB-0012).
- Site service tested against the CRM's real website door: tabs and emoji in messages, replaced photos removed, sync spaced under the door limit, photo sizes and alt text (WEB-0011).
- Website built (not live): all pages in en/nl/pl, scroll story with crane, three motion tiers, site service for forms, showcases and JARVIS (WEB-0005…0009).
- Logo: final files of direction A, including print PDFs (WEB-0004).
- Blueprint, shared harness files and website brief (no code yet).
- Glossary: 20 terms from the CRM data model added; glossary signed (HUB-0006).
