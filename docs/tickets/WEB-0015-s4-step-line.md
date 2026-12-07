# WEB-0015 S4: one step line instead of crossfading captions

Status: done (2026-12-07)

In the moving tiers the five per-image captions sat on top of each other and crossfaded, so for a moment two captions overlapped (known gap from build 01). Now the moving tiers hide the per-image captions and show one line "1 Measure · 2 Frame · 3 Board · 4 Finish · 5 Hand over" under the images with the current step lit. Static keeps one caption per image. Same text in every tier (R-T2).

## Acceptance criteria
- [x] e2e: moving tier shows the step line with exactly one step lit and no per-image caption; static shows five captions and no step line
