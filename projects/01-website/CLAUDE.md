# 01 Website — project rules

Read the root `CLAUDE.md` first; it wins where this file is silent. Then `BRIEF.md` in this folder.

- **Scope of this folder**: only 01 Website. Never import code from another `projects/*` folder. Talk to other projects only through `docs/contracts/`.
- **Owns**: page content and published showcase copies.
- **Depends on**: CRM lead intake and showcase feed (`crm-lead-intake.md`, `website-showcase-feed.md`). The site must work, with static content, when the CRM is down.
- **Drive**: domain → spec → test → build → review → E2E → **visual check** (375 px and 1440 px screenshots, reduced-motion on, no VIGA assets).
- **Specs** live in `specs/` here; one spec per feature, from `templates/spec.md`.
- **Before a PR leaves draft**: `npm test`, `npm run typecheck`, `npm run lint` in this folder, plus contract tests for every contract this project touches.
- **Changelog**: add a line to `CHANGELOG.md` in the same commit as the behaviour change.
- **Status**: no code yet. The stack is proposed in `BRIEF.md` and becomes final with its ADR.
