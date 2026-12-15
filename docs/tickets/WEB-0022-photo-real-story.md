---
owner: Geo
home: repo
readers: AI → AI
shape: templates/ticket.md
gate: human sign-off on the PR
---
# WEB-0022 — Photo-real hero, own images per section, floor explorer

- **Asked by**: Geo, 2026-12-15: "the site looks so damn flat and boring … generate more images for different sections so its not the same ones everywhere … when u click a floor in the building, it shows the same images like when u scroll down … there are many empty sections with just a color … i want the hero to be much improved with more effects and life. 3d itself is ugly."

## What changed
- **S1 hero** (`Hero.astro`, `scripts/hero.ts`): layered dusk photo. The crane lowers the gold I into the name; scrolling finishes the tower floor by floor behind a glowing line with sparks; gold dust, pointer parallax and a slow push-in.
- **S2 road** (`Truck.astro`): photo-real truck with our wordmark, turning wheels, headlight beam, reflection, rain, and a city that slides past.
- **S3**: seen from inside the trailer. The doors open and the page drives out onto the street where the S4 time-lapse starts.
- **S5 floor explorer** (`scripts/floors.ts`, `content/floor-rooms.json`): each floor opens a full-screen room, bare and finished, with a drag line and a lift panel (buttons, arrow keys). Six rooms over 15 floors: lobby, office, clinic, apartment, hotel suite, penthouse.
- **S7–S11**: a photo of its own behind every section; S10 has one per trade.
- **Inner pages**: own hero photo, own service cards, a canal-side time-lapse on Projects, photo or plaster backgrounds instead of flat colour. `tests/e2e` fails if two home sections share a photo (the street of S3–S5 is one scene on purpose).
- The WebGL intro (`intro3d.ts`, `gl-kit.ts`), the loader and the `three` dependency are removed. The full tier now means more particles and sparks.
- Fixed: the Menu button ran off the screen at 375 px.

## Quality pass (Geo, 15 Dec 2026: "be more careful and professional")
Found by looking at every home section in en, nl and pl, and fixed: cards under the truck cut off; "VERDIEPING", "WYKOŃCZENIA?" and "Opdrachtgevers" broken or cut; the S6 sequence opened on the finished room; the crane crossed out "BCR"; outlined trade titles blotted on phones; people cropped out of phone hero photos. A new e2e test checks every title on the pages in the menu, in three languages at 375, 768, 1024 and 1440 px.

## Rest of the site (Geo, 15 Dec 2026: "not only screenshots i gave you … many stuff that need improvements")
- Phone menu: a full-screen panel with big links instead of a small dropdown; Escape closes it.
- Footer: page links, a quote button and a skyline; it stays at the bottom on short pages.
- 404: a designed page in three languages. Privacy, Imprint and project detail pages get the same header and title band as the rest. Project detail pages have not been seen on screen yet: there are no showcases to show.
- Form: marks the wrong fields and goes to the first one; clearer error and thank-you messages.
- About (values) and Freelancers (trades): photo cards. Contractors: the gold line runs along the job steps while scrolling.

## Images
Generated with GPT Image 2.6 on Geo's account. Every scene carries the "Illustration" label with a `PH-…` id (R-PH1); the two background textures (plaster wall, metal studs: `tex-*.webp`) do not. They are stand-ins, never presented as Excalibur projects; real site photos replace them.

## Open for Geo
- Room texts on the floor explorer are drafts.
- WEB-0002 named Three.js; this ticket drops it (see the amendment there).

## One visual style (Geo, 15 Dec 2026: "the whole aesthetic must be better")

- One gold: `--paint` is now the logo's on-dark gold `#d4a646`; `--brass` is the gradient for buttons and gold cards.
- Header: dark glass with the white wordmark, the quote button in brass. Headlines share one condensed type.
- "Illustration" labels stay on every scene, as small dark glass pills instead of yellow blocks.
- The flat gold closing sections are replaced by one evening photo per page (`close-*.webp`, labels `PH-CLOSE-*`); `tex-gold.webp` is removed.
- A faint film grain lies over every page.
