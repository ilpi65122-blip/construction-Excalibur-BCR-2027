# WEB-0019 Home page rebuilt after the reference video (eight effects)

Status: done (2026-12-15).

Geo, 15 Dec 2026, re-sent the @webloved reference video (uploaded as mp4) and listed eight effects: the I as a real beam lifted by the crane; hook follows scroll with a small swing; split screen with a 3D truck above and content sliding sideways below; wheel rotation = distance / radius; portal through the truck's doors; street time-lapse of 5+ images from one angle; day counter 001–640 with 4 phase ticks; 15-strip floor picker ("Level 07", click to step inside). Our own name, colours (gold, not orange), text and images; nothing copied from the reference (frame study in project files `website/reference-video/study.md`).

## What changed
- One WebGL canvas behind S1–S3 (`src/scripts/intro3d.ts`, shared kit `src/scripts/gl-kit.ts`): 3D wordmark, crane, steel-beam I, truck, road, door portal. Replaces `van3d.ts`, `scene3d.ts`, `gl-look.ts`, `gl-slot.ts`, `Van.astro`.
- `src/scripts/home.ts` and `src/components/Home.astro` rewritten for the new section order (spec amendment 15 Dec); styles in `src/styles/home.css`; display font Archivo (width axis) and a CC0 city HDRI from `@pmndrs/assets` (exact versions pinned).
- Formulas in `src/lib/story.ts`: `cableLength`, `dayLabel`, `levelLabel` (unit tests added).
- Street stills `street-1…5.webp` (Higgsfield GPT Image 2.6, 2688 px originals in project files `website/generated/street/`), labelled Illustration and tagged placeholder. Tower floors measured in `content/tower.json`.
- `truck-side.webp` rendered from the 3D truck. Header floats over the home page (nav pill on desktop, menu button below 1080 px).
- e2e: floor test now expects 15 strips ("Level 15" first); the step-line test moved from S4 to S6 (`#inside`), where the steps now live.

## Cost
Higgsfield: 6 images × 2 credits = 12 credits.

## Acceptance criteria
- [x] All eight effects present on the full tier; lite and static tiers keep the same text (R-T1, R-T2)
- [x] en/nl/pl keys complete (i18n test)
- [x] unit, e2e, typecheck, lint pass; build passes; `build:production` still refuses while placeholders remain
- [x] Screenshots at 1440 and 375 px checked
