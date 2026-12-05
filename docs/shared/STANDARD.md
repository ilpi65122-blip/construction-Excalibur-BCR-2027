---
owner: Geo
home: construction-Excalibur-BCR-2027 (hub) · synced to every repo
readers: AI → AI
shape: standard
gate: human sign-off
---

# Excalibur BCR — the standard (all four repos)

Source of truth: the hub repo `construction-Excalibur-BCR-2027`, file `docs/shared/STANDARD.md`. Edit it only there; `scripts/sync-shared.ps1` copies it to the other repos.

## The standard — 10 questions, 10 rules, 18 philosophies

Every artifact and every step is held to these. The one-line meanings are how *this* project applies them.

### Questions (ASK)

1. **Who owns it?** A named human signs it off. No owner, no artifact.
2. **Where does it live?** Repo, forge, project tool or Git — one home, linked from the others.
3. **Who reads it?** Write for the reader: AI → AI artifacts are precise and fielded; AI → human ones are short.
4. **Already exists?** Search the repo and `docs/shared/sources.md` before writing anything new.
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

## Lifecycles each skill must manage

| Lifecycle | Steps |
|---|---|
| Artifact | create → read → update → archive |
| Branch / Git | commit → rebase → fast-forward → delete branch |
| Task | select → assign → execute → close |
| Agent | configure → launch → collect result → terminate |
| Checks | validate → review → approve or reject |
| Failure | detect → diagnose → retry once → escalate to Geo |
