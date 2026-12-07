# WEB-0013 JARVIS website door to contract (jarvis-read-doors §C, v1 rev. 1)

Status: done (2026-12-07)

## Why
JARVIS now reads real doors. The site service already served C1–C3 (WEB-0009); this ticket brings the
door fully in line with the contract's rules and C5 before JARVIS reads it.

## Door
`https://www.excalibur-bcr.nl/api/v1/jarvis/` (nginx → site service `/api/v1/jarvis/*`), token
`WEB_TOKEN_JARVIS` in the site service env (same value in JARVIS). Code: `service/app.ts`.

| Path | Answer |
|---|---|
| `GET /health` (C1) | status, buildVersion, builtAt, placeholdersInBuild, showcaseFeed, leadRelay |
| `GET /showcases` (C2) | `{ items: [ { showcaseId, state, liveSince, sourceUpdatedAt, imagesOk } ] }` |
| `GET /forms/stats?date=YYYY-MM-DD` (C3) | `{ date, items: [ { kind, lang, submitted, forwarded, rejectedAsSpam, rejectedInvalid, failedCrmDown } ] }`; date defaults to today in Amsterdam |

## Changes
- C5 error body `{ error: { code, message, requestId, fields? } }` and `X-Request-Id` on every answer.
- `400 invalid` for an unknown query parameter or a date that is not a calendar date (was 200, and 500 for month 13).
- `404 notFound` for other paths on the door, only after the token check.
- Rule 5: 60 requests a minute, then `429 rateLimited` with `Retry-After`.
- `Cache-Control: no-store`; no cookies.

## Acceptance criteria
- [x] JR-01 write methods 405; JR-02 wrong/missing token 401
- [x] JR-04 no name, e-mail, phone, IBAN or KvK in any answer after real form traffic
- [x] JR-09 placeholders reported in C1
- [x] C5 shape, unknown filter and bad date 400, unknown path 404, rate limit 429 (tests/service/jarvis-door.test.ts)
