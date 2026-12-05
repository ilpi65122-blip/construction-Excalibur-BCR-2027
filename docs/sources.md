---
owner: Geo
home: repo
readers: AI → AI
shape: source register
gate: none (reference)
---

# Sources — what we carry over, and from where

These folders are on the owner's PC, outside this repo. **Read only. Never edit, never copy secrets, data or `.env` from them.** We port *patterns and decisions*, then rewrite for the construction domain. Last read: 5 December 2026.

## CRM model — `C:\Users\Mire Link\100- CRM ronif` (Bellangio CRM, real estate)

Carry over:
- **Stack**: Node 24, npm workspaces, TypeScript strict, ESM; `apps/web` (React + Vite), `apps/api` (Fastify), `apps/worker` (durable event worker with lease claiming and retries); `packages/contracts`, `packages/db`, `packages/i18n`, `packages/ui`, `packages/workflows`; PostgreSQL with forced row-level security per tenant.
- **Spec-first API**: requests and responses validated against `specs/openapi.json`; any endpoint change goes into the spec first plus an ADR.
- **Migrations are append-only** files with checksums; never edit an applied migration.
- **Domain commands are the only write path** (API and worker both call them).
- **Tests**: unit (vitest), integration on an ephemeral PostgreSQL, HTTP smoke, Playwright e2e; test records named "PW …"/"Smoke …" and cleaned up.
- **Read-only "coordinator door"** (`/api/v1/coordinator/*`, token per app, no personal data, whitelisted fields): the model for how JARVIS reads the CRM.
- **Completion report rule**: say what runs, which tests passed, what is still a stub.
- Invoices, products/packages, tasks, agenda, relations, client portal, staff accounts with one general administrator.

Leave behind: real-estate dossiers, KeySoftware parity, forms import, keys/signboards.

## Smart Invoice model — `C:\Users\Mire Link\02 Smart invoice System CRM 2026` (Beent bot)

Carry over:
- **Agents**: orchestrator, message collector (Telegram + WhatsApp), data parser (AI extraction from free text), storage, invoice generator, PDF distributor (e-mail + archive + chat notification).
- **Productiebon / mandagenregister** data model: freelancer and contractor blocks, bon number `YYYY-NN`, ISO week, project number/name/place, timesheet Ma–Za + total, production rows (activity, qty, unit, unit price, total), per-meter or per-hour mode. The bot first asks *invoice or productiebon*.
- **Worker vs Manager roles** on the bot; manager features behind a flag.
- **Kill-switch per feature** (`enabled:false` = zero effect on the live pipeline).
- **Project Manager Agent plan**: Budget engine (m² × contractor price/m² → budget; labour + materials → cost → margin), Plan engine (m² ÷ productivity m²/man-day → crew and duration), Tracking engine (actual hours + actual m² vs plan), editable `material-factors` and `productivity` tables, takeoff only with human confirmation.
- Confirm-by-readback after every write; 429 backoff.
- Local archive layout `invoices/<year>/W<week>/<freelancer>/…pdf`.

Leave behind: writing into an external PHP CRM by browser automation (Puppeteer) — here the CRM is ours and has an API; Notion as storage; secrets in plaintext `settings.json` (flagged as a risk in the source itself).

## JARVIS model — `C:\Users\Mire Link\11 - MAPEX -- app 2026` (MAPEXX AI Core)

Carry over:
- **Orchestrator + specialist agents**, each with an allow-list of tools, schema-validated calls, a per-turn cap, read-only turns that cannot write.
- **Harness**: durable runs saved step by step that **park at a Review gate** for a human; failed step retried alone; scheduled runs never approve themselves.
- **Trust boundary**: outside text (chat messages, web pages, files) fenced as untrusted.
- **Reviewer before the gate**: an independent model grades each deliverable; a failing draft goes back once.
- **Connectors** to the owner's apps: read-only, one token per app, least rights, whitelisted fields, no personal data, https only (`docs/MARKET-CONNECTORS.md`).
- **Matching / signals in plain code** with a score and reasons; a person presses GO.
- Health report, usage and spending guard, encrypted key store, regression suite + live smoke + graded eval.

Leave behind: real-estate agents and market pool; the fast tier on a small model (rule 3: no Haiku); one shared password for all users.

## Website model — TikTok `@webloved` video 7712937739099835670 ("VIGA")

Viewed on 5 December 2026: the first seconds of the video and the creator's caption. TikTok asked for a login after that, so the full 37 s was **not** watched frame by frame. The structure in `projects/01-website/BRIEF.md` comes from the caption, which lists the eight techniques used. Ask Geo for screenshots or the live URL before the design ticket.
