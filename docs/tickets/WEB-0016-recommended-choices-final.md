# WEB-0016 Take the recommended answers: van final, visitor counter picked

Status: done (2026-12-07)

Geo, 7 Dec 2026: "continue without asking for approvals". So the two website choices still waiting on him take the recommended answer. He can change either later.

- The code-built 3D van (WEB-0010) is the final S2/S3 van. The placeholder tag `PH-VAN-3D` is removed from `src/components/Home.astro`; spec rows S2/S3 name the code-built van.
- Cookie-free visitor counter (decision P4): self-hosted GoatCounter on the VPS (single program, SQLite file, no cookies, no personal data). Installed with the go-live; nothing on the site changes before then.

Still Geo's: company details, real photos (PH-TIMELAPSE-n, PH-SHOWCASE-NUMBERS, PH-TOWER-DUSK, PH-BEFORE-1, PH-AFTER-1), the VPS, the trademark check, the native nl/pl check, going live.

## Acceptance criteria
- [x] No `PH-VAN-3D` in `src/` or the built `dist/`; the other placeholders are still marked and `build:production` still refuses them (R-PH1)
- [x] Spec, WEB-0010 ticket, sprint file and CHANGELOG say what was decided
