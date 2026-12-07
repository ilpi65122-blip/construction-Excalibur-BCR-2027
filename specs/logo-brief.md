---
owner: Geo
home: construction-Excalibur-BCR-2027 · specs
readers: AI → AI, AI → human (also hand-out for a human designer)
shape: brief (logo)
gate: human sign-off
status: signed — Geo, 7 Dec 2026
ticket: WEB-0001
---

# Logo brief — Excalibur BCR

## What the company is (one paragraph for the designer)

Excalibur BCR is a construction team leader in the Netherlands. Big contractors give it interior finishing work (drywall and metal stud, ceilings, insulation, finishing); Excalibur leads its own crews of freelancers, many of them Polish, and delivers on time and on quality. The logo must say **reliable, precise, strong** to a Dutch site manager, and look right on a van, a hi-vis vest and an invoice.

## What to make

1. **Wordmark** `EXCALIBUR BCR`, all capitals, one line. "BCR" may be lighter or smaller than "EXCALIBUR", never a different typeface family.
2. **The "I"** of EXCALIBUR is drawn as an object that can leave the word: the website's opening animation has a crane lift it out (spec S1, S10). Decided (Geo, 7 Dec 2026): a **steel I-beam whose top end is cut to a sword tip**. The letter must still read as an "I" at 24 px high.
3. **Symbol**: the "I" object alone, for favicon, app icon, helmet sticker, social avatar.
4. **Stacked version**: EXCALIBUR over BCR, for square spaces.

## Typeface direction

A strong, geometric or grotesque sans with an open licence (so the website can self-host it): candidates Archivo, Barlow, Inter Tight, Space Grotesk (heavy weights). Wide and solid, not condensed-fashion, not script, no outline effects. The same family becomes the website's headline font.

## Colour

- One accent colour plus near-black and white. Decided accent (Geo, 7 Dec 2026): **gold**, in a shade that passes 4.5:1 contrast as text on white or is used only on near-black. Give the exact HEX, RGB, CMYK and a Pantone/RAL match (RAL is needed for van livery and signs).
- **Not orange** (that is the reference site's livery) and no red/white/blue (reads as a flag).
- Until this logo is signed the website uses the placeholder token `--accent: #8A8F98` (neutral steel grey), clearly not final.

## Must work

| Use | Requirement |
|---|---|
| Van side and rear | One colour (white on dark, or black on light), readable from 30 m |
| Hi-vis vest, helmet sticker | One colour, symbol only, 40 mm wide |
| Invoice, productiebon (PDF, printed) | Black only, 35 mm wide, prints cleanly on an office laser printer |
| Website header | 32 px high on a phone, light and dark backgrounds |
| Favicon | Symbol at 16 × 16 and 32 × 32 px |
| E-mail signature | PNG at 2× size, under 30 KB |

No gradients, shadows or thin hairlines that disappear at small size or in one colour.

## Files to deliver

- Vector: SVG and PDF of every version (wordmark, stacked, symbol), full colour, black, white.
- PNG of each at 512 px and 2048 px wide, transparent background.
- The "I" object as a separate SVG with its pivot point marked (where the crane hook holds it) — the website animation needs it.
- `favicon.ico`, 180 px Apple touch icon, 512 px maskable icon.
- One page of usage: clear space (height of the "I"'s sword tip), minimum sizes, colour codes, what not to do.
- The font name and licence.

## Never

- Anything taken from the VIGA reference (name, mark, crane-letter drawing, livery, fonts as used there). Our crane mechanic is a website technique; our "I" object and drawing are our own.
- Stock clip-art swords, shields or knights; a medieval look. The sword is a hint in the beam, not a coat of arms.
- Trademark risk: before signing, search the Dutch/Benelux (BOIP) and EU (EUIPO) registers for "Excalibur" in construction classes (37) and note the result here.

## Who makes it

Recommended: Claude makes **three directions** from this brief as SVG drafts for Geo to pick; the chosen one is refined into the final files above. A human designer can take over at any point using this same brief (that would be a cost decision for Geo).

## Done when

Geo picks a direction and signs the final files; the website replaces `PH-LOGO-WORDMARK`, `PH-I-OBJECT` and the `--accent` placeholder in one ticket.
