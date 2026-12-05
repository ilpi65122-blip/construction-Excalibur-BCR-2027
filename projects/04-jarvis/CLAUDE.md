# 04 JARVIS — project rules

Read the root `CLAUDE.md` first; it wins where this file is silent. Then `BRIEF.md` in this folder.

- **Scope of this folder**: only 04 JARVIS. Never import code from another `projects/*` folder. Talk to other projects only through `docs/contracts/`.
- **Owns**: signals, reports, proposals and its run log.
- **Depends on**: the read-only doors of the CRM, Smart Invoice and Website (`jarvis-read-doors.md`). Never writes to another project except through a proposal a human approved.
- **Drive**: domain → spec → test → build → review.
- **Specs** live in `specs/` here; one spec per feature, from `templates/spec.md`.
- **Before a PR leaves draft**: `npm test`, `npm run typecheck`, `npm run lint` in this folder, plus contract tests for every contract this project touches.
- **Changelog**: add a line to `CHANGELOG.md` in the same commit as the behaviour change.
- **Status**: no code yet. The stack is proposed in `BRIEF.md` and becomes final with its ADR.
