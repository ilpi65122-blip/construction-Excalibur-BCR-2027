# 03 Smart Invoice — project rules

Read the root `CLAUDE.md` first; it wins where this file is silent. Then `BRIEF.md` in this folder.

- **Scope of this folder**: only 03 Smart Invoice. Never import code from another `projects/*` folder. Talk to other projects only through `docs/contracts/`.
- **Owns**: chat sessions and drafts only. The final record is in the CRM.
- **Depends on**: CRM write API (`crm-write-api.md`). Dry-run sending until Geo switches a channel live.
- **Drive**: domain → spec → test → build → review.
- **Specs** live in `specs/` here; one spec per feature, from `templates/spec.md`.
- **Before a PR leaves draft**: `npm test`, `npm run typecheck`, `npm run lint` in this folder, plus contract tests for every contract this project touches.
- **Changelog**: add a line to `CHANGELOG.md` in the same commit as the behaviour change.
- **Status**: no code yet. The stack is proposed in `BRIEF.md` and becomes final with its ADR.
