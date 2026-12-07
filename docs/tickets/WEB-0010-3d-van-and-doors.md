# WEB-0010 S2 van and S3 doors in 3D (full tier)

Status: done (2026-12-07)

## Goal
Spec S2 "a 3D work van driving" and S3 "camera moves behind the van, rear doors open, we fly into the dark", full tier only (R-T1). Lite and static stay as built in WEB-0006.

## Change
- `src/scripts/van3d.ts`: our own van built in code from the 2D van's side profile (body, gold stripe, wordmark on the side, cab windows, four wheels, two rear doors, dark cargo space). No other brand's van or livery.
  - S2: side view, the van drives across with the band; wheels turn by distance ÷ radius.
  - S3: the camera swings behind the van, the doors open 0 → 110° (`doorDeg`), the camera flies in and the screen goes dark; the S3 text comes up as it does (`portalCamera` in `src/lib/story.ts`).
  - Narrow screens step the camera back so the van fits the width.
- `src/scripts/gl-slot.ts`: R-M1 "at most one WebGL canvas on screen". The crane (S1) and the van (S2/S3) register their sections; only the section covering most of the viewport draws, every other scene hides its canvas and shows its SVG.
- One canvas serves S2 and S3 and moves between them. Loaded after first paint like the crane.
- R-M1: more than 5 frames over 33 ms drops the van back to the SVG van and CSS doors for the visit.

## Acceptance criteria
- [x] full tier: 3D van in S2, door fly-through in S3 (screenshots at 1440 and 375 px, headless Chromium with SwiftShader)
- [x] lite and static unchanged; R-T2 same text in every tier (e2e)
- [x] at most one WebGL canvas visible at a time (checked per scroll step: the crane canvas is hidden while the van draws)
- [x] maths unit-tested (`portalCamera`, `vanDrive`)

## Open
- The S2 placeholder tag `PH-VAN-3D` stays: the spec asked for a van model placeholder. If Geo accepts this code-built van as final, the tag can go; that is his design call.
