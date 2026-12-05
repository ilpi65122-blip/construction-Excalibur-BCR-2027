# Excalibur BCR — harness blueprint

This file is the blueprint every Claude Code session reads first. It answers the six blueprint questions (Systems, Current pipeline, Handoff artifacts, Simplify, Responsibility, Repo) for this repository, and holds the questions, rules and philosophies every step is checked against. Decide enough to start; update this file as we learn (by a ticket, like any other change).

Status on 5 December 2026: **blueprint only.** No application code exists yet. The first step is ticket 0001 (`docs/tickets/0001-domain-glossary-and-data-model.md`).

## 0. What we are building and for whom

**Excalibur BCR** is a construction *team leader*. It wins jobs from **big contractors** (hoofdaannemers), staffs them with its own **freelancers** (ZZP'ers, subcontractors), manages delivery on time and on quality, invoices the contractor **per hour or per m²**, pays the freelancers and other costs (suppliers, affiliates), and keeps the **margin**. Everything below exists to keep that margin visible and under control.

Four separate projects, connected by written contracts (`docs/contracts/`):

| # | Project | Folder | What it is | Owns these records |
|---|---|---|---|---|
| 01 | **Website** | `projects/01-website/` | Public presentation portal. Scroll-driven 3D construction site, modelled on the structure of the "VIGA" reference (see its brief), with Excalibur BCR's own name, text, photos and logo. Contact/order-intake form. | Page content, published project showcases (copies, approved by JARVIS + human) |
| 02 | **CRM** | `projects/02-crm/` | The working record and **single source of truth**: contractors, freelancers, projects (order intake), rate agreements, weekly timesheets and m² measurements, invoices in and out, costs, payments, budgets. | All business records |
| 03 | **Smart Invoice** | `projects/03-smart-invoice/` | WhatsApp/Telegram bot. Freelancers and the manager type a message ("week 23, Glashaven, Ma8 Di8 …, 228 m² gipsplaat"); agents turn it into a timesheet, productiebon (per m² or per hour), invoice or report, confirm it with the sender, write it **through the CRM API**, and send the PDF to the contractor or affiliate. | Chat sessions and drafts only (never the final record) |
| 04 | **JARVIS** | `projects/04-jarvis/` | Supervisor. Reads CRM, Smart Invoice and Website through read-only doors, computes budget/time/quality/finance signals in plain code, writes reports and warnings, and proposes actions (publish a showcase, chase a payment, stop over-paying hours) that a human approves. | Signals, reports, proposals, its own audit log |

The full business brief and the money model are in [`docs/brief.md`](docs/brief.md); the words we use are pinned in [`docs/glossary.md`](docs/glossary.md).

## 1. Systems — what systems do we use?

| Need | System | Notes |
|---|---|---|
| Code, review, tickets | **GitHub** repo `ilpi65122-blip/construction-Excalibur-BCR-2027` | Issues = tickets, PRs, labels. Local folders mirror tickets in `docs/tickets/` until GitHub Issues are in use. |
| Living documents | Markdown in this repo (`docs/`, `projects/*/`) | Brief, glossary, specs, ADRs, sprint, findings. |
| Agent harness | Claude Code: this `CLAUDE.md`, one `CLAUDE.md` per project, `.claude/agents/`, `templates/` | Skills are added under `.claude/skills/` when a step repeats three times. |
| Runtime | Node 24 + TypeScript for 02/03/04, Vite + Three.js + GSAP for 01, PostgreSQL for 02 | Carried over from the owner's working projects (see `docs/sources.md`); confirmed in ADR-0001. |
| Chat channels | Telegram Bot API; WhatsApp (provider is an open decision, see §9) | Only project 03 talks to chat users. |
| Hosting | One **Hostinger VPS KVM 2** (2 vCPU, 8 GB RAM, 100 GB NVMe), EU data centre, dedicated to Excalibur BCR; each project its own process, user and subdomain behind nginx | ADR-0002. Deploy over SSH with CLIs, not the Hostinger MCP (rule 8). Upgrade in place to KVM 4 when needed. |
| Languages | **English** (main), **Dutch** (second), **Polish** (third) in all four projects | ADR-0003. Keys in English; every user-facing text in all three. |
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
| Idea → Shape | brief | `docs/briefs/` or `projects/NN-*/BRIEF.md` | goal, who it is for, what done looks like |
| Shape → Cut | spec, ADR, glossary | `projects/NN-*/specs/`, `docs/adr/`, `docs/glossary.md` | behaviour, edge cases, decisions |
| Cut → Test/Build | ticket + build order | GitHub Issue (mirror in `docs/tickets/`) | expected/actual, acceptance criteria, files it may touch |
| Test → Build | failing tests | the project's `tests/` | the oracle the implementer cannot change |
| Build → Review | commit(s) + PR | Git + GitHub | diff, acceptance criteria, test results |
| Review → Ship | findings | `docs/reviews/` | each finding, severity, what was done |
| Ship → Maintain | merged change, release note | `main`, `projects/NN-*/CHANGELOG.md` | what changed, how to roll back |
| Runtime → Plan | runtime report, JARVIS warning | `docs/runtime/` | impact, evidence, reproduction, unknowns |
| Project → Project | contract | `docs/contracts/` | the only thing two projects may assume about each other |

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
- **Design-driven layer only for project 01** (and the CRM's screens once they exist). JARVIS and Smart Invoice are domain/spec-driven.
- **No new infrastructure we don't need**: no message queue, no microservices inside a project, no Kubernetes. One process per project.
- **Reuse before build**: the owner already has working patterns (CRM spec-first API, Beent bot productiebon, MAPEX harness). Port the pattern, not the code, and record what was ported in `docs/sources.md`.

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

```
CLAUDE.md                  ← this blueprint (all sessions)
docs/
  brief.md glossary.md sources.md
  adr/ contracts/ tickets/ reviews/ runtime/ sprints/
projects/
  01-website/      CLAUDE.md BRIEF.md specs/ (app code later)
  02-crm/          CLAUDE.md BRIEF.md specs/
  03-smart-invoice/CLAUDE.md BRIEF.md specs/
  04-jarvis/       CLAUDE.md BRIEF.md specs/
templates/                 ← every artifact's shape
.claude/agents/            ← implementer, test-writer, spec-reviewer
.github/                   ← PR and issue templates
```

- **Separate**: one branch per ticket, `ticket/<NNNN>-<slug>`, worked in its own git worktree. Projects never import each other's code; they talk only through `docs/contracts/`.
- **Check**, before a PR leaves draft: the project's `npm test`, `npm run typecheck`, `npm run lint`; for 01 also the visual check (screenshots at 375 px and 1440 px, reduced-motion on); for contract changes the contract tests on both sides.
- **Commit**: one ticket = one commit, message from `templates/commit-message.txt` (`git config commit.template templates/commit-message.txt`). Trailers: `Ticket: NNNN`.
- **Merge**: rebase onto `main`, fast-forward only. No merge commits. Branch deleted after landing. History on `main` is append-only.

## 7. The standard — 10 questions, 10 rules, 18 philosophies

Every artifact and every step is held to these. The one-line meanings are how *this* project applies them.

### Questions (ASK)

1. **Who owns it?** A named human signs it off. No owner, no artifact.
2. **Where does it live?** Repo, forge, project tool or Git — one home, linked from the others.
3. **Who reads it?** Write for the reader: AI → AI artifacts are precise and fielded; AI → human ones are short.
4. **Already exists?** Search the repo and `docs/sources.md` before writing anything new.
5. **Right place?** Does it belong in this project, or in the contract between two?
6. **Matches our patterns?** Same template, same naming, same stack as the rest.
7. **Did we break anything?** Run the full project test suite and the contract tests, not just the new test.
8. **What does it gate?** Name the next step this artifact unblocks or blocks.
9. **Source of truth?** For business data it is the CRM. For behaviour it is the spec. For history it is Git.
10. **Built what was asked?** Re-read the ticket's acceptance criteria against the result, line by line.

### Rules (RULE)

1. **Parallelise over sequencing** — independent tickets run in parallel worktrees; check work dependency and shared files first.
2. **One act per step** — a step does one thing and produces one artifact.
3. **No Haiku — capability over cost** — agents run on the most capable model; cheap models are not used for judgement, code or money.
4. **Test author ≠ code author** — the test-writer agent writes the failing tests; the implementer may not edit them.
5. **Review reads past the diff** — the reviewer reads the ticket, spec, surrounding code and history, not only changed lines.
6. **History is append-only at the trunk** — never rewrite `main`.
7. **File artifacts are Markdown** — briefs, specs, tickets, ADRs, findings, reports: `.md` with front matter.
8. **Avoid MCP — prefer on-demand CLIs** — `gh`, `git`, `npm`, `psql`, project scripts. An MCP server needs an ADR.
9. **One ticket = one commit** — atomic, revertable, traceable via the `Ticket:` trailer.
10. **Land by rebase, never merge** — fast-forward onto `main`.

### Philosophies (PHIL)

1. **Trust the artifact** — if it isn't written, it didn't happen; act on the artifact, not on memory of a chat.
2. **Artifacts are the bridge** — between stages, sessions, agents and the four projects.
3. **Subagents are hands, not authors** — they execute a ticket; the session owns direction and integration.
4. **Git is a deliberately authored story** — commits are written to be read later.
5. **Design before decomposition** — glossary, data model and contracts before any ticket is cut.
6. **Phases don't share a session** — plan, build and review run in separate sessions; the artifact carries the context.
7. **Artifacts are for AI, not humans** — structured fields over prose; humans read the summary.
8. **Direction from the session, discretion to the agent** — the session says what and where to stop; the agent decides how.
9. **Merge marks real divergence** — a merge commit would only mean two truths; we rebase instead.
10. **The integration point never freezes** — `main` is always green and deployable.
11. **Living knowledge infrastructure** — docs are updated in the same ticket that changes behaviour.
12. **Git is its own context layer** — `git log` and trailers are read before changing a file.
13. **A coder marking its own homework gets gamed** — implementer never reviews or tests its own work.
14. **Trust the envelope, attack the contents** — accept the template's shape; challenge every claim inside it (numbers, "tested", "done").
15. **The cull is visible** — dropped tickets, rejected findings and removed features are recorded with a reason.
16. **Gates sit on content, never a vcs op** — sign-off is on the spec, the findings, the PR content; not on "it was pushed".
17. **The bridge test** — could a fresh session continue from the artifacts alone? If not, the artifact is incomplete.
18. **AI is the primary producer and consumer** — write artifacts so the next agent can act on them without asking.

## 8. Lifecycles each skill must manage

| Lifecycle | Steps |
|---|---|
| Artifact | create → read → update → archive |
| Branch / Git | commit → rebase → fast-forward → delete branch |
| Task | select → assign → execute → close |
| Agent | configure → launch → collect result → terminate |
| Checks | validate → review → approve or reject |
| Failure | detect → diagnose → retry once → escalate to Geo |

## 9. Open decisions (owner)

Geo answered on 5 December 2026:

| # | Decision | Answer | Where recorded |
|---|---|---|---|
| 1 | One repo or four? | Open: ADR-0001 proposes one repo, four independent projects | ADR-0001 (proposed) |
| 2 | WhatsApp | **Number comes later.** Build Telegram first; WhatsApp behind a switch, provider chosen when the number arrives (Cloud API preferred) | `projects/03-smart-invoice/BRIEF.md` |
| 3 | Languages | **English main, Dutch second, Polish third** | ADR-0003 |
| 4 | Hosting | **Hostinger.** Recommendation: one dedicated VPS KVM 2, EU | ADR-0002 (proposed, Geo buys the plan) |
| 5 | Model provider for agents | Open (rule 3 applies) | — |
| 6 | Logo and photos | **None yet.** Build with clearly marked placeholders; the design ticket includes a logo brief | `projects/01-website/BRIEF.md` |
| 7 | Domain name | Open: needed before the first deploy | — |

## 10. Reading order for a new session

1. This file. 2. `docs/brief.md`, `docs/glossary.md`. 3. The project's `CLAUDE.md` and `BRIEF.md`. 4. `docs/contracts/` if the ticket touches another project. 5. The ticket. Nothing else unless the ticket points to it.
