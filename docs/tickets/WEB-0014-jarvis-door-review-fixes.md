# WEB-0014 JARVIS website door: review fixes (JV-0021)

Status: done (2026-12-07)

Findings from the JARVIS thread's review of the website door (JARVIS repo `docs/reviews/JV-0021-findings.md`, "Notes for the hub"). None blocked JARVIS.

| # | Finding | Fix |
|---|---|---|
| 1 | C1 sent `buildVersion: ""` with the env example (C3 wants a value) | empty `BUILD_VERSION` counts as unset (`dev`); example says `dev` and how deploy fills it |
| 2 | `BUILT_AT`, `PLACEHOLDERS_IN_BUILD` not checked at start-up | `configProblems()` in `service/config.ts`; the service refuses to start on a bad value. Door times are whole-second UTC (`isoNow`) |
| 3 | raw `WEB_TOKEN_JARVIS` compared; C2 wants only a SHA-256 hash stored | `WEB_TOKEN_JARVIS_SHA256` (one or two hashes for rotation); a plain token is hashed at load and not kept; constant-time hash compare |
| 4 | `lastSyncAt` stamped on failed attempts too | new optional `lastOkSyncAt` kept across failures; contract HUB-0013 (v1 rev. 2) |

## Acceptance criteria
- [x] each fix has a test in `tests/service/`
- [x] contract change carried in the same PR (HUB-0013)
