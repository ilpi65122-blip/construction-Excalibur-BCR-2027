---
owner: Geo
home: repo
readers: AI → AI
shape: templates/ticket.md
gate: human sign-off on the PR
---
# WEB-0021 — More realistic 3D truck

- **Asked by**: Geo, 2026-12-15: "i want the truck to look more realistic".
- **Files**: `src/scripts/gl-kit.ts` (`buildTruck`), `public/assets/illustrations/truck-side.webp`, `src/components/Home.astro` (img size).

## Acceptance criteria
1. Tractor cab is a rounded extruded side profile with a raked windscreen, door and window lines, mirrors, steps, grab handle, fuel tank, exhaust stack, air horns, roof markers.
2. Front: recessed chrome grille with the gold bar, LED headlight clusters, fog lights, bumper.
3. Wheels: chrome rims, tyres with tread relief.
4. Trailer: red/white contour marking, amber side markers, side underrun rails.
5. S8 still image re-rendered from the new model.
6. `npm test`, `npm run typecheck`, `npm run lint`, visual check pass.

## Notes
- The page redesign written in this thread at the same time was dropped in favour of PR 24 (WEB-0020), which Geo is already viewing; the patch is kept at `/mnt/project-files/website/alt-pages-web-0020/full-alt-redesign.patch` (cull visible, PHIL 15).

## Outcome
Built twice at the same time: once on `main` (the criteria above) and once on PR 24. Both 3D trucks, and `gl-kit.ts` itself, are superseded by the photo-real truck of WEB-0022 (Geo, 15 Dec 2026: "3d itself is ugly").
