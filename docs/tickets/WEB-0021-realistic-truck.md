# WEB-0021 A more realistic 3D truck

Status: built, waiting for Geo's review (2026-12-15).

Geo, 15 Dec 2026: "I want the truck to look more realistic." The tractor unit was a rounded box with a black square for a window.

## What changed (`src/scripts/gl-kit.ts`, `buildTruck`)
- Cab rebuilt from its side profile: rounded nose, raked windscreen and side windows you can see into (dashboard, two seats, steering wheel on the left), roof, header with sun visor and amber marker lamps, wipers, pearl-white paint with the gold blade, door line and handles, grab handle, two-part mirrors, steps, a fender over the steer axle, side deflectors, exhaust stack, air intake, and air and power lines to the trailer.
- Nose: grille with chrome bars, headlights with a gold daytime strip, amber corner lamps, fog lamps, bumper and step.
- Trailer: side under-run rails instead of a solid black panel, mudflaps, yellow reflective contour strips, road grime low on the sides, amber and white rear lamps.
- Wheels: tyre tread (bump map) and rims with hand holes.
- `public/assets/illustrations/truck-side.webp` (S8) re-rendered from the new model (orthographic side view, transparent).
- The interface the scroll story uses (`group`, `wheels`, `wheelR`, `doors`, `rearX`, `doorY`, `boxH`) is unchanged.

## Acceptance criteria
- [x] Truck reads as a real cab-over tractor with a box trailer; doors and wheel turning still work
- [x] typecheck, lint, unit tests, build pass; screenshots of S1–S3 checked at 1440 px
