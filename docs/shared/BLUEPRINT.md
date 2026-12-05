---
owner: Geo
home: hub repo construction-Excalibur-BCR-2027 · docs/shared/BLUEPRINT.md (synced to every repo)
readers: AI → AI, AI → human
shape: blueprint (six questions)
gate: human sign-off
---

# Excalibur BCR — harness blueprint (all four repos)

The six blueprint answers (Systems, Current pipeline, Handoff artifacts, Simplify, Responsibility, Repo) for the whole Excalibur BCR system. Every repo's `CLAUDE.md` imports this file and `STANDARD.md`. Edit only in the hub; decide enough to start, update as we learn (by a ticket).

## 0. What we are building and for whom

**Excalibur BCR** is a construction *team leader*. It wins jobs from **big contractors** (hoofdaannemers), staffs them with its own **freelancers** (ZZP'ers, subcontractors), manages delivery on time and on quality, invoices the contractor **per hour or per m²**, pays the freelancers and other costs (suppliers, affiliates), and keeps the **margin**. Everything below exists to keep that margin visible and under control.

Four separate projects in four repositories, connected by written contracts (`docs/shared/contracts/`), ADR-0001:

| # | Project | Repository | Address (ADR-0004) | What it is | Owns these records |
|---|---|---|---|---|---|
| 01 | **Website** + hub | `construction-Excalibur-BCR-2027` | `www.excalibur-bcr.nl` | Public presentation portal: scroll-driven 3D construction site, structured like the "VIGA" reference, with Excalibur BCR's own name, text and images. Quote and freelancer forms. Also the **hub** for every shared file. | Page content, published showcase copies |
| 02 | **CRM** | `construction-Exc-BCR-CRM` | `crm.excalibur-bcr.online` | The working record and **single source of truth**: contractors, freelancers, projects (order intake), rate agreements, weekly timesheets and m² measurements, invoices in and out, costs, payments, budgets. | All business records |
| 03 | **Smart Invoice** | `construction-Exc-BCR-SmartSys-Inv` | `bot.excalibur-bcr.online` | Telegram (WhatsApp later) bot: a chat message becomes a timesheet, productiebon (per m² or per hour), invoice or report, confirmed by the sender, written **through the CRM API**, sent as PDF to the contractor or affiliate. | Chat sessions and drafts only |
| 04 | **JARVIS** | `construction-Exc-BCR-JARVIS` | `jarvis.excalibur-bcr.online` | Supervisor: reads CRM, Smart Invoice and Website through read-only doors, computes budget/time/quality/finance signals in code, writes reports and warnings, proposes actions a human approves. | Signals, reports, proposals, its audit log |

The full business brief and the money model are in [`docs/shared/company-brief.md`](company-brief.md); the words we use are pinned in [`docs/shared/glossary.md`](glossary.md).

## 1. Systems — what systems do we use?

| Need | System | Notes |
|---|---|---|
| Code, review, tickets | **GitHub**, four repos under `ilpi65122-blip` (ADR-0001) | Issues = tickets, PRs, labels. Tickets are mirrored in each repo's `docs/tickets/` until GitHub Issues are in use. |
| Living documents | Markdown: shared ones in the hub's `docs/shared/` (synced), repo-own ones in `BRIEF.md`, `specs/`, `docs/` | Brief, glossary, specs, ADRs, sprint, findings. |
| Agent harness | Claude Code: each repo's `CLAUDE.md` imports this BLUEPRINT and the STANDARD; `.claude/agents/`, `templates/` synced from the hub | Skills are added under `.claude/skills/` (in the hub, then synced) when a step repeats three times. |
| Runtime | Node 24 + TypeScript for 02/03/04, Vite + Three.js + GSAP for 01, PostgreSQL for 02 | Carried over from the owner's working projects (`docs/shared/sources.md`); final per repo in its first ADR. |
| Chat channels | Telegram Bot API now; WhatsApp when Geo's number arrives (Cloud API preferred) | Only project 03 talks to chat users. |
| Hosting | One **Hostinger VPS KVM 2** (2 vCPU, 8 GB RAM, 100 GB NVMe), EU data centre, dedicated to Excalibur BCR; each project its own process, user and subdomain behind nginx | ADR-0002. Deploy over SSH with CLIs, not the Hostinger MCP (rule 8). Upgrade in place to KVM 4 when needed. |
| Languages | **English** (main), **Dutch** (second), **Polish** (third) in all four projects | ADR-0003. Keys in English; every user-facing text in all three. |
| Domains | `excalibur-bcr.nl` public site and e-mail; `*.excalibur-bcr.online` for the apps | ADR-0004. |
| AI models | Anthropic Claude, mid tier (Sonnet) by default, top tier only behind a switch, never the smallest tier; model id from env | ADR-0005. Economy by design: code does the numbers, caching, batches, spending cap. |
| Runtime evidence | Server logs + `runtime-report.md` files; error tracker optional later | Every incident gets a templated runtime report. |
| CLIs over MCP | `git`, `gh`, `npm`, `psql`, `node` scripts | Rule 8: prefer on-demand CLIs. |

## 2. Current pipeline — from an idea to a finished result

The AI SDLC loop, five stages, one loop. Every pass ends where the next one starts. **People set direction. Agents execute. Evidence informs the next step.**

```
 Plan ──► Code ──► Test ──► Deploy ──► Maintain ──┐
  ▲                                                │
  └──────────── runtime evidence, findings ◄───────┘
```

Layered drive (spec-driven at the core, wrapped outwards):

```
Domain ► Prototype ► Unit test ► Spec ► Build ► Review ► E2E ► Visual check
(glossary) (design)   (red)      (contract)        (other agent) (website only)
```

| Stage | Phase | Who | Input artifacts | Output artifact | Gate |
|---|---|---|---|---|---|
| 1. Idea | Plan | Geo / Excalibur BCR | conversation, WhatsApp note | **brief** (`templates/brief.md`) | Geo signs the brief |
| 2. Shape | Plan | Claude session | brief, glossary, relevant code | **spec** + **stories** + **ADR** when a decision is made | Geo signs spec + ADR |
| 3. Cut | Plan | Claude session | spec | **tickets** (`templates/ticket.md`) + **build order** (waves of independent tickets) | Geo approves the sprint |
| 4. Test first | Review | **test-writer** agent (not the implementer) | ticket acceptance criteria, spec | failing tests, committed first | tests fail for the right reason |
| 5. Build | Build | **implementer** agents, one worktree per ticket, parallel where independent | ticket, spec, failing tests, relevant code | code + one commit per ticket | tests green, typecheck, lint |
| 6. Review | Review | **spec-reviewer** agent (read-only) + session | diff, ticket, spec, test results, history | **findings.md** (`templates/finding.md`) | every finding fixed or answered |
| 7. Ship | Ship | session opens a **draft PR**; Geo merges | PR (`templates/pr.md`) | merged change on `main` (rebase) | Geo's sign-off on the PR |
| 8. Maintain | Setup | session + JARVIS | logs, user feedback, JARVIS warnings | **runtime-report.md** → new ticket | Geo triages |

## 3. Handoff artifacts — what does each stage pass to the next?

Each activity starts with a focused slice, never the whole history.

| From → To | Artifact | Home | Context passed |
|---|---|---|---|
| Idea → Shape | brief | `BRIEF.md` of the repo; company level in `docs/shared/company-brief.md` | goal, who it is for, what done looks like |
| Shape → Cut | spec, ADR, glossary | `specs/`, `docs/adr/` (repo) or `docs/shared/adr/` (cross-project), `docs/shared/glossary.md` | behaviour, edge cases, decisions |
| Cut → Test/Build | ticket + build order | GitHub Issue (mirror in `docs/tickets/`) | expected/actual, acceptance criteria, files it may touch |
| Test → Build | failing tests | the repo's `tests/` | the oracle the implementer cannot change |
| Build → Review | commit(s) + PR | Git + GitHub | diff, acceptance criteria, test results |
| Review → Ship | findings | `docs/reviews/` | each finding, severity, what was done |
| Ship → Maintain | merged change, release note | `main`, the repo's `CHANGELOG.md` | what changed, how to roll back |
| Runtime → Plan | runtime report, JARVIS warning | `docs/runtime/` | impact, evidence, reproduction, unknowns |
| Project → Project | contract | hub `docs/shared/contracts/` (synced) | the only thing two projects may assume about each other |

Every artifact answers the four questions in its front matter:

```yaml
owner: Geo            # a human signs off
home: repo            # repo · forge · project tool · git
readers: AI → AI      # AI → AI · AI → human · human → AI · human → human
shape: templates/ticket.md
gate: human sign-off
```

## 4. Simplify — which stages and artifacts can we drop or merge?

- **One person, one owner.** Geo is product owner, approver and release manager; no separate QA or architect role. Stages 1–3 can run in one sitting; they still produce three artifacts.
- **No sprint ceremony.** A "sprint" is a `sprint.md` listing the tickets of one wave group. No estimates in points.
- **Stories only when there is a user flow.** Back-office rules (money formulas) go straight into the spec.
- **ADR only for a real decision** (a choice with alternatives). Not for every file.
- **Design-driven layer only for the Website** (and the CRM's screens once they exist). JARVIS and Smart Invoice are domain/spec-driven.
- **No new infrastructure we don't need**: no message queue, no microservices inside a project, no Kubernetes. One process per project.
- **Reuse before build**: the owner already has working patterns (CRM spec-first API, Beent bot productiebon, MAPEX harness). Port the pattern, not the code, and record what was ported in `docs/shared/sources.md`.

## 5. Responsibility — what Claude creates, what Geo signs off

| Claude (session + agents) creates | Geo signs off |
|---|---|
| specs, stories, ADR drafts, tickets, build order | brief, spec, every ADR, the sprint |
| failing tests (test-writer agent), code (implementer agents) | — (agents check each other) |
| findings (reviewer agent), PR description, release notes | every PR merge into `main` |
| runtime reports, JARVIS reports and warnings | any action JARVIS proposes that writes, sends or publishes |
| website copy drafts, chat-bot replies drafts | anything published on the website; any real invoice or payment sent to a contractor or freelancer |

Hard lines Claude never crosses:

- Never push to `main`, never merge a PR, never force-push a shared branch.
- Never send a real message, invoice or e-mail to a contractor, freelancer or affiliate during development. Sandbox/dry-run until Geo switches a channel live in writing.
- Never commit `.env`, tokens, passwords, BSN numbers, IBANs or real client data. Seeds are synthetic.
- Never invent money: every amount is computed by code from stored rates and quantities, never by a model.
- Never copy the VIGA site's name, logo, photos, text or code. The reference gives structure and feel only.
- Never edit the owner's source folders (`C:\Users\Mire Link\100- CRM ronif`, `…\11 - MAPEX -- app 2026`, `…\02 Smart invoice System CRM 2026`). Read only.

## 6. Repo — how we separate, check and merge changes

Every repo has the same layout:

```
CLAUDE.md            ← this repo's rules; imports docs/shared/BLUEPRINT.md and STANDARD.md
BRIEF.md             ← this project's brief
CHANGELOG.md
docs/shared/         ← synced from the hub; edit ONLY in the hub
  BLUEPRINT.md STANDARD.md company-brief.md glossary.md sources.md SYNCED-FROM.md
  adr/ contracts/
docs/adr/ docs/tickets/ docs/reviews/ docs/runtime/
specs/               ← one spec per feature
templates/  .claude/agents/  .github/   ← synced from the hub
(src/, tests/, deploy/ once code exists)
```

The hub (`construction-Excalibur-BCR-2027`) also has `docs/sprints/` (cross-project build order) and `scripts/sync-shared.ps1`.

- **Separate**: one branch per ticket, `ticket/<NNNN>-<slug>`, worked in its own git worktree. Repos never import each other's code; they talk only through the contracts.
- **Check**, before a PR leaves draft: `npm test`, `npm run typecheck`, `npm run lint`; contract tests for every contract the repo touches; for the Website also the visual check (screenshots at 375 px and 1440 px, reduced-motion on).
- **Commit**: one ticket = one commit, message from `templates/commit-message.txt` (`git config commit.template templates/commit-message.txt`). Trailer: `Ticket: <REPO>-NNNN`.
- **Merge**: rebase onto `main`, fast-forward only. No merge commits. Branch deleted after landing. History on `main` is append-only.
- **Shared files**: change in the hub first (its own ticket and PR), then run `scripts/sync-shared.ps1` and land one `chore(harness): sync shared files from hub <sha>` commit per repo.

## 7. Hard lines and the standard

The questions, rules, philosophies and lifecycles are in [`STANDARD.md`](STANDARD.md). They apply to every artifact and every step in all four repos.
