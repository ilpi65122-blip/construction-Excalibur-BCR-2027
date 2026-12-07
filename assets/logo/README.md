---
owner: Geo
home: construction-Excalibur-BCR-2027 · assets/logo
readers: AI → AI, AI → human
shape: logo files (from specs/logo-brief.md)
gate: human sign-off
status: draft — final files of direction A, waiting for Geo's look
ticket: WEB-0004
---

# Excalibur BCR — logo files

Direction A (beam-blade), picked by Geo on 7 December 2026 from `assets/logo-drafts/`. The stacked version is direction C, its square partner. Usage page: `excalibur-bcr-logo-usage.png`.

## Files

| Need | File |
|---|---|
| Master vector, one line | `excalibur-bcr-wordmark-{colour,colour-on-dark,black,white}.svg` |
| Master vector, stacked | `excalibur-bcr-stacked-{colour,colour-on-dark,black,white}.svg` |
| Symbol (the "I") | `excalibur-bcr-symbol-{colour,black,white}.svg` |
| Print | `pdf/*.pdf` (vector) |
| Transparent PNG | `png/*-512.png`, `png/*-2048.png` |
| Website | `web/favicon.ico` (16/32/48), `web/app-icon-{16,32,192,512}.png`, `web/apple-touch-icon-180.png`, `web/maskable-icon-512.png`, `excalibur-bcr-app-icon.svg`, `excalibur-bcr-maskable-icon.svg` |
| E-mail signature | `web/email-signature-400.png` (shown at 200 px, under 30 KB) |
| Website animation | `excalibur-bcr-i-object.svg`: the "I" at cap height 1000 units; crane-hook pivot at the top centre (`data-pivot-x`, `data-pivot-y`, `#pivot` guide circle, hide it in the site) |

## Colours

| Name | HEX | RGB | CMYK | Use |
|---|---|---|---|---|
| Excalibur gold | `#A87B1E` | 168 123 30 | 0 27 82 34 | the "I" on light backgrounds; `--accent` |
| Gold on dark | `#D4A646` | 212 166 70 | 0 22 67 17 | the "I" on ink or dark backgrounds |
| Gold for small text | `#8F6914` | 143 105 20 | — | website text and links on white (5.0:1) |
| Ink | `#15171B` | 21 23 27 | 22 15 0 89 | letters; `--ink` |

Paint and print: confirm with a physical swatch before ordering; nearest RAL to check is RAL 1024 (gold) and RAL 9017 (ink).

## Font

Archivo Black (900) for EXCALIBUR, Archivo Medium (500/800) for BCR, by Omnibus-Type, SIL Open Font License 1.1 (free for commercial use, may be self-hosted). In the files the letters are vector outlines, so no font is needed to open them.

## Rules

Clear space on every side = the width of the gold "I". Minimum: wordmark 30 mm / 120 px wide, stacked 20 mm / 80 px, symbol 6 mm / 16 px. Invoices and productiebonnen: black wordmark, 35 mm wide, top left. Never stretch, recolour (never orange), add effects, place the colour logo on gold or busy photos, or retype it.

## Trademark check (open)

The Benelux (BOIP) and EU (EUIPO / TMview) registers could not be reached from the build environment on 7 Dec 2026, so the search for "Excalibur" in class 37 (construction) and class 35 is **not done yet**. Do it before printing van livery or signs: https://www.boip.int (Merken zoeken) and https://www.tmdn.org/tmview. The company's trade name registration at the KvK is separate from a trademark.

## Generated with

`assets/logo` was generated from Archivo glyph outlines plus a drawn "I" (steel I-beam, sword point below the bottom flange), rendered with Playwright. Regenerate rather than hand-edit if proportions change.
