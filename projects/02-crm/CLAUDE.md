# 02 CRM — project rules

Read the root `CLAUDE.md` first; it wins where this file is silent. Then `BRIEF.md` in this folder.

- **Scope of this folder**: only 02 CRM. Never import code from another `projects/*` folder. Talk to other projects only through `docs/contracts/`.
- **Owns**: every business record (relations, projects, rates, weeks, invoices, costs, payments). It is the source of truth.
- **Depends on**: nothing. Others depend on it: keep its doors backward compatible; a breaking change needs an ADR and a version bump of the contract.
- **Drive**: domain → spec → test → build → review → E2E.
- **Specs** live in `specs/` here; one spec per feature, from `templates/spec.md`.
- **Before a PR leaves draft**: `npm test`, `npm run typecheck`, `npm run lint` in this folder, plus contract tests for every contract this project touches.
- **Changelog**: add a line to `CHANGELOG.md` in the same commit as the behaviour change.
- **Status**: no code yet. The stack is proposed in `BRIEF.md` and becomes final with its ADR.
