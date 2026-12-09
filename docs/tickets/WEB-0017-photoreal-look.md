# WEB-0017 Photoreal look: generated photos and real materials in 3D

Status: done (2026-12-09).

Geo, 8 Dec 2026, after opening the local preview: "is not realistic like the video i send you .. is more like an animated version". He picked "Yes, about 9 credits for stills" on the card (Higgsfield credits on his account).

## What changed
- S4 time-lapse, S6 tower at dusk, S7 before/after: the line drawings are replaced by photoreal generated images (Higgsfield, GPT Image 2.6, 1024 px, re-encoded WebP q82) in `public/assets/illustrations/`. Each still carries the "Illustration" label and its `data-placeholder` tag, because the brief says generated images never pass for a real Excalibur project; real site photos replace them and the production build still refuses to run until then (R-PH1).
- Time-lapse uses one room from one camera position: step 1 `room-1-measure`, step 3 `room-3-board`, step 5 `room-5-handover`. Until their own images exist, step 2 reuses step 3 and step 4 reuses step 5. Before/after uses steps 1 and 5 (same angle, so the slider lines up).
- S6 floor strips moved to the new tower's floors.
- 3D crane and van (full tier): filmic tone mapping, a studio reflection environment made in code, soft sun shadows on an invisible floor, clear-coated paint, metal and rubber materials, rounder van body (`src/scripts/gl-look.ts`).
- Spare generated image `office-unfinished.webp` and copies of all images: project files `website/generated/`.

## Cost
5 images × 1 credit = 5 Higgsfield credits so far (of 21.5). The rest stopped at the service's daily limit ("grace period").

## Acceptance criteria
- [x] No line drawing left in S4, S6, S7; every generated image is labelled "Illustration"
- [x] `build:production` still fails while illustrations stand in for real photos
- [x] unit 65, e2e 31 pass; screenshots at 1440 and 375 px checked
- [x] Steps 2 and 4 get their own images (WEB-0018)

## Follow-up WEB-0018 (2026-12-09)
- Time-lapse steps 2 (`room-2-frame`, metal studs) and 4 (`room-4-ceiling`, taped walls and suspended ceiling) now have their own images, from the same camera position as steps 1, 3 and 5.
- Before/after moved to its own room: `office-unfinished` → `office-finished`, with a worker in a hi-vis vest checking the wall (spec S7).
- 3 more credits, 8 in total (Geo approved about 9).
