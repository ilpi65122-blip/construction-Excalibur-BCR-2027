---
owner: Geo
home: construction-Excalibur-BCR-2027 · specs
readers: AI → AI, AI → human
shape: templates/spec.md
gate: human sign-off
status: signed — Geo, 7 Dec 2026
ticket: WEB-0001
---

# Spec — Public website design (www.excalibur-bcr.nl)

## Purpose

Fix what the public website shows, in which order, how it moves, what stands in for the missing logo and photos, and what a visitor gets when 3D, motion or the CRM are not available. The build sprint is cut from this file. Source: `BRIEF.md` (reference: TikTok `@webloved` "VIGA" video, structure and techniques only).

## Summary for Geo

One long scroll story on the home page, ten sections, from a crane lifting the "I" out of **EXCALIBUR BCR** to two buttons at the end: **Request a quote** and **Work with us**. Six plain pages next to it. Full 3D on computers and good phones; a lighter version on weak phones; a still-image version for people who switch motion off. Everything works in English, Dutch and Polish. Until the logo and photos exist, every stand-in is labelled `PLACEHOLDER` and the site cannot go live while one is left.

## Behaviour

### Pages (sitemap)

Each page exists under `/en/`, `/nl/`, `/pl/`. `/` redirects to the browser's language if it is nl or pl, else `/en/` (R-L1).

| Path (en) | Page | Content |
|---|---|---|
| `/en/` | Home | The scroll story, sections S1–S10 |
| `/en/about/` | About | Who Excalibur BCR is, the team-leader model, area served |
| `/en/contractors/` | For contractors | What we take on, how we bill (per m² or per hour, weekly productiebon), quote form |
| `/en/freelancers/` | For freelancers | What working with us looks like, how and when you get paid, application form |
| `/en/projects/` | Projects | Showcase list; `/en/projects/<slug>/` one showcase |
| `/en/contact/` | Contact | Quote form, e-mail, phone, WhatsApp button (hidden until the number exists, see P9) |
| `/en/privacy/` | Privacy | GDPR (AVG) notice: what the forms collect, sent to the CRM, kept how long |
| `/en/imprint/` | Imprint | Company name, address, KvK, BTW (from Geo) |

Page slugs are translated (`/nl/opdrachtgevers/`, `/pl/dla-wykonawcow/` …) and listed in `locales/<lang>.json`; `hreflang` links all three versions plus `x-default` = en.

Header on every page: wordmark (left), menu (Projects, Contractors, Freelancers, About, Contact), language switcher EN · NL · PL, button **Request a quote**. Footer: short company line, contact, KvK/BTW, Privacy, Imprint, language switcher.

### Home: the scroll story

`p` = progress of the section through the viewport, 0 → 1. Each section is pinned while its animation runs, then scrolls away. Copy lines in quotes are working text; final wording is translated and reviewed before launch (ADR-0003).

| # | Section | What the visitor sees | Motion (full tier) | Placeholder | Lite / static fallback |
|---|---|---|---|---|---|
| S1 | Hero: the lift | White screen, big near-black **EXCALIBUR BCR** wordmark, a tower crane. As you scroll, the crane hook lowers, takes the "I" and lifts it out of the word. Line under it: "We lead the crews that finish your building." | Cable length = lerp(short, long, p); hook swing = sin(t·2)·0.03 rad; "I" leaves the word between p 0.4 and 0.8 | `PH-LOGO-WORDMARK` (temporary wordmark in the chosen typeface), `PH-I-OBJECT` (simple beam model) | Lite: same scene, 2D SVG crane, no WebGL. Static: one still image of the lifted "I" |
| S2 | Services band | Top half: a 3D work van driving; bottom half: a band of service names sliding sideways | Band translateX = −p·(band width − 100vw); wheel rotation = distance ÷ radius | Code-built van (WEB-0010, final; unbranded, accent colour stripe) | Lite: van as flat image, band slides. Static: services as a plain list |
| S3 | Into the van | Camera moves behind the van, rear doors open, we fly into the dark | Doors open 0 → 110°; next section is swapped in while the screen is dark | Code-built van (WEB-0010, final) | Lite/static: fade to dark, no 3D |
| S4 | How a building gets finished | The same street from one angle: empty shell, then studs, boards, ceilings, finished. Short captions: "Measure · Frame · Board · Finish · Hand over" | Crossfade through 5 images of one view, one per 0.2 of p | `PH-TIMELAPSE-1…5` (generated illustrations, labelled "Illustration") | Lite: same crossfade. Static: the 5 images as a row with captions |
| S5 | One project in numbers | Finished building, big day counter, 4 phase ticks | day = round(1 + p·(days − 1)); phases tick at fixed days | Numbers are static content (`content/showcases/<slug>.json`, entered by hand) until the data model has fields for them; `PH-SHOWCASE-NUMBERS` until a real project is entered | Static: final number and 4 phases shown at once |
| S6 | Pick a floor | Building at dusk; floors light up on hover or tap ("Level 03"); click opens that showcase or zone | 10–15 invisible strips over the building; glow on hover | `PH-TOWER-DUSK` | Lite/static: list of floors as buttons |
| S7 | Before / after | Unfinished room → finished room with drywall, ceiling, finishing; a worker in hi-vis | Crossfade unfinished → finished with p; on touch a drag slider | `PH-BEFORE-1`, `PH-AFTER-1` | Static: both images side by side |
| S8 | Our model | Dark section, accent type: **"Own team leaders. Own crews."** Diagram: contractor → Excalibur BCR → freelancers, with one line each on what it means for the contractor | Lines draw in with p | none (type only) | Same, no draw-in |
| S9 | Trade panels | Full-width accent-colour panels, one big word each: Drywall · Ceilings · Insulation · Finishing | Panels slide up over each other | none | Same, stacked |
| S10 | Closing call | The crane hook comes back holding the "I" as a button. Line: "Got a building to finish?" Two buttons: **Request a quote** · **Work with us** | Hook lowers into place at p 0–0.5 | `PH-I-OBJECT` | Static: line and two buttons |

Services in S2 and S9 come from one list in `content/services.json` (P1 in Questions).

### Rules (each testable)

1. **R-L1 Languages.** Every visible string comes from `locales/en.json`, `nl.json`, `pl.json`. A key missing in any of them fails the test suite. English is the fallback at runtime.
2. **R-T1 Motion tiers.** On load the site picks one tier and never mixes them:
   - **full**: WebGL2 available, `prefers-reduced-motion` not set, device memory ≥ 4 GB (or unknown) and at least 4 CPU cores.
   - **lite**: motion allowed but the full test fails, or `Save-Data` is on. No WebGL; SVG and image crossfades only.
   - **static**: `prefers-reduced-motion: reduce`, or JavaScript fails. No pinning, no scroll animation; every section shows its final state.
   - A small switch in the footer ("Reduce motion") forces static and is remembered in the browser.
3. **R-T2 Same content in every tier.** All text, links, buttons and forms exist in all three tiers; a test compares the visible text of the home page across tiers.
4. **R-M1 Motion budget.** Full tier: steady 60 fps target, a frame that takes over 33 ms more than 5 times in a section drops that section to lite for the visit. At most one WebGL canvas on screen at a time. No section pinned for longer than 2 screen heights of scroll (S1 and S2 may use 3). Scroll is never hijacked: the browser's own scrolling drives every animation.
5. **R-P1 Performance budget** (measured on a mid-range phone profile, 4G, Lighthouse):
   - Largest contentful paint ≤ 2.5 s; total blocking time ≤ 200 ms; layout shift ≤ 0.1.
   - JavaScript on first load ≤ 150 KB gzip; 3D library and models load only after first paint and only in the full tier.
   - Each 3D model ≤ 1.5 MB (compressed glTF); all 3D for the home page ≤ 5 MB.
   - Images in AVIF/WebP with a JPEG fallback, sized for 375 / 768 / 1440 / 2560 px wide screens.
6. **R-A1 Accessibility.** WCAG 2.2 AA: text contrast ≥ 4.5:1, every animation's meaning also in text, keyboard reaches every button and floor in S6, visible focus, the 3D canvas is hidden from screen readers and the same content is in the page as text.
7. **R-PH1 Placeholders.** Every placeholder file lives in `assets/placeholder/`, its name starts with its id (`PH-…`), and it shows the word `PLACEHOLDER` (or `Illustration` for S4/S7 images) on screen. The production build fails while any page references a file in `assets/placeholder/`.
8. **R-PH2 No fake projects.** A generated image is always labelled "Illustration". It is never shown on a showcase page or next to a real project's name or numbers.
9. **R-C1 Colour.** One accent colour token `--accent`, plus near-black `--ink`, white `--paper`, one dark dusk-blue `--dusk` for 3D night scenes, and grey steps. Until the logo is signed `--accent` is the placeholder value from the logo brief. Construction orange is not used (it is the reference's livery).
10. **R-F1 Forms.** Two forms: quote request (`lead.kind = quote`) and freelancer application (`lead.kind = freelancerApplication`). The browser posts same-origin to the **site service** (`POST /api/forms/quote`, `POST /api/forms/freelancer`), which relays to the CRM through `crm-lead-intake/v1` holding the token server-side; the site service keeps nothing (no database, no file, no log of form contents). Fields follow the `lead` entity in the CRM data model: name, email (required), phone, company name, message (optional); `kind` and `lang` are set by the endpoint and page, never by the visitor. A short privacy notice under each form links to Privacy (no consent tick needed, per the contract). Spam: empty honeypot field, form open ≥ 3 s, ≤ 5 submissions per IP per hour; a rejected one gets the same thank-you page. No third-party captcha.
11. **R-F2 CRM down.** If the site service or the CRM behind it does not answer within 12 s (the contract lets the site service retry the CRM for up to 10 s) or answers with an error, the visitor sees "We could not send this right now" with the e-mail address and a button that opens an e-mail with their text filled in. Nothing is lost silently.
12. **R-S1 Showcases.** The site service syncs `website-showcase-feed/v1` (nightly and on demand) and triggers a static rebuild; showcases, are copied into the site, and are served as static pages. If the feed is down the last published copy stays. With zero published showcases, S5 and S6 use placeholders and the Projects page says "Projects coming soon"; the production build then requires S5/S6 to switch to a text-only version (no placeholder may go live, R-PH1).
13. **R-S2 Contractor names** appear only when the showcase has `showContractor = true`.
14. **R-SEO1** Each page has its own title and description per language, Open Graph image, `sitemap.xml` with all three languages, `robots.txt`; structured data `GeneralContractor` with address and KvK once known.
15. **R-PR1 Privacy.** No tracking cookies and no cookie banner: analytics, if any, is cookie-free and self-hosted on the VPS (Q4). Fonts are self-hosted (no Google Fonts calls).
16. **R-V1 Visual check.** Before a website PR leaves draft: screenshots of every page at 375 px and 1440 px in all three tiers, in en, plus the home page in nl and pl (longest strings).

## Edge cases

- Polish and Dutch words are longer: every headline must fit at 375 px without breaking a word mid-line; the S9 panel words are sized to the longest language.
- Visitor changes language mid-scroll: the same section in the other language opens.
- Very wide screens (> 2560 px): content capped at 1600 px, scenes letterboxed on `--paper`.
- Landscape phone: S1–S3 fall back to lite (too little height for pinning).
- Tab in background: animation loop stops.
- Form sent twice: the CRM contract decides duplicates; the site disables the button after the first send.

## Data

Reads only. `lead` (create via contract), `showcase` (`title`, `summary` {en,nl,pl}, `place`, `year`, `imagePaths`, `showContractor`, `status = published`) — names as in the CRM data model and glossary. Site content: `content/services.json`, `content/pages/<page>.<lang>.md`, `locales/<lang>.json`. S5 numbers (`durationDays`, four `phases` with day numbers) are not in the data model or the showcase feed (known gap in `website-showcase-feed/v1`), so they are static site content per showcase, entered by hand, until a later CRM ticket adds them.

## Interfaces

- **Site service** (website-internal): one small server process at `https://www.excalibur-bcr.nl/api/` that relays the two forms, syncs the showcase feed and serves the website's JARVIS door. Defined in `crm-lead-intake.md` (hub PR #3).
- `crm-lead-intake/v1` (site service → CRM, POST) — HUB-0004.
- `website-showcase-feed/v1` (site service ← CRM, GET) — HUB-0005; no day counter fields (S5 uses static content).
- `jarvis-read-doors/v1` §C website door (JARVIS ← site service) — HUB-0003.
- Hosting: static files from nginx plus the site service on the Hostinger VPS (ADR-0002), `www.excalibur-bcr.nl` (ADR-0004).

## Worked example

A visitor on a three-year-old Android phone, Polish browser, motion allowed: `/` → `/pl/`. Device memory 3 GB → **lite** tier. First paint shows the wordmark and the line in Polish in 1.6 s. She scrolls: the SVG crane lifts the "I"; the services band slides; S4 crossfades five illustrations, each labelled "Ilustracja". At S10 she taps **Work with us**, fills name and e-mail, sends. The CRM is being restarted, so after 10 s of retries the site service gives up: she sees the fallback message with the e-mail address and an "open e-mail" button with her text already in it.

## What done looks like

This file, `specs/logo-brief.md` and `BRIEF.md` are signed by Geo. The build sprint can then be cut into tickets (stack ADR, prototype of S1, tiers, pages, forms, showcase build, visual check) without new questions except the content Geo still owes (services list check, imprint details, WhatsApp number, photos).

## Questions for Geo (each has a recommended answer)

| # | Question | Recommended | Answer |
|---|---|---|---|
| P1 | Services to show: Drywall & metal stud · Ceilings · Insulation · Finishing · Team staffing. Right? | Yes, as listed | Yes, as listed (Geo, 7 Dec) |
| P2 | The "I" the crane lifts: a steel beam, a sword, or a steel beam with a sword tip? | Steel beam with a sword tip (construction and "Excalibur" in one) | Steel beam with a sword tip (Geo, 7 Dec) |
| P3 | Accent colour (replaces the reference's orange): gold, safety yellow, or steel blue? | Gold (sword, quality); final shade from the logo | Gold (Geo, 7 Dec) |
| P4 | Count visitors with a cookie-free counter on your own server? | Yes, cookie-free, so no cookie banner | Yes, cookie-free (Geo, 7 Dec) |
| P5 | Closing line: "Got a building to finish?" | Yes (we can change it any time) | Yes (Geo, 7 Dec) |

## Decisions

Geo signed BRIEF.md, this spec and specs/logo-brief.md on 7 Dec 2026, taking every recommended answer: P1 services list as written; P2 the "I" is a steel I-beam with a sword tip; P3 accent colour gold (final shade from the logo); P4 cookie-free self-hosted visitor counter, no cookie banner; P5 closing line "Got a building to finish?".

Technical amendment, same day (no change to what visitors see): forms go through the site service defined in the contracts (hub PR #3) because the CRM token cannot sit in a browser; the S5 day counter is static content because the data model has no fields for it. The browser waits 12 s instead of 8 s because the signed lead-intake contract gives the site service a 10 s retry budget.

Recommended answers taken, 7 Dec 2026 (Geo: "continue without asking for approvals"; he can change either later, WEB-0016): the code-built 3D van from WEB-0010 is the final S2/S3 van, so its placeholder tag `PH-VAN-3D` is gone; the cookie-free visitor counter (P4) is a self-hosted GoatCounter on the VPS (one small program with its own SQLite file, no cookies, no personal data), installed with the go-live.

Amendment 8 Dec 2026 (Geo: the site must look realistic like the reference video, not animated; WEB-0017): stand-in images are photoreal generated illustrations, still labelled "Illustration" and still blocking the production build until real site photos replace them. The 3D scenes use physically based materials, reflections and soft shadows.

Amendment 15 Dec 2026 (Geo re-sent the reference video with eight named effects; WEB-0019). The home page now runs, top to bottom: **S1** 3D wordmark under a gold tower crane; the I of EXCALIBUR is a steel beam the crane lifts out of the name; cable length = lerp(short, long, p), sway rotation.z = sin(2t)·0.03. **S2** split screen: the 3D truck (tractor + box trailer in our livery) on the top half, the content band below sliding sideways, translateX = −p·(track width − 100vw); wheel rotation = distance / wheel radius. **S3** portal: the camera goes behind the truck, the rear doors open 110°, it flies into the box and the next section swaps in while it is dark. **S4** street time-lapse: 5 stills of one street from one camera (empty lot → lit tower), crossfaded by scroll, with day = round(1 + p·639) from 001 to 640 and four phase ticks (days 1, 210, 420, 640). **S5** floor picker: 15 invisible strips over the finished tower; hover or focus glows and says "Level NN", click steps inside. **S6** inside the floor: the five-room time-lapse (Measure, Frame, Board, Finish, Hand over). Then S7 Built for the finish, S8 own team leaders (truck side view), S9 before/after, S10 trade panels, S11 closing line. Lite tier keeps every section with SVG and DOM instead of WebGL; static tier shows the same text and images without motion (R-T1, R-T2). The day numbers and tower are an example project (`content/showcase-numbers.json`, `content/tower.json`), still marked placeholder.
