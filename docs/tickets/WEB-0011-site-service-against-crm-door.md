# WEB-0011 Site service against the real CRM website door

Status: done (2026-12-07)

## Goal
Run the site service against the CRM's real website door (CRM PR 15: `POST /api/v1/leads`,
`GET /api/v1/showcases`, images) and fix what does not match on the website side.

## What the local run showed
CRM PR 15 head 6467452 on PostgreSQL 16, a `website` door token with `leads:create,showcases:read`,
the site service on Node 22 with `node service/main.ts`.

| Check | Result before | Fix |
|---|---|---|
| Lead in nl and pl, phone, company, line breaks | 201, stored as `new`, door `website` | none needed |
| Message with a pasted tab | site service refused it (`message invalid`) | tab becomes a space (contract refuses control characters) |
| 2,000 emoji or Polish letters | site service counted UTF-16 units and refused it; CRM counts characters | count code points like the CRM |
| Showcase sync, ETag, sha256, withdraw | worked; withdrawn copy and images removed | none needed |
| Showcase photo replaced in the CRM | old photo files stayed on the website and stayed reachable | files no longer in the feed are deleted |
| Sync of 35 photos | hit the door's 30 a minute; a visitor's lead in the same minute got the fallback | image downloads wait out 429 (Retry-After) and are spaced by `SYNC_GAP_MS` (3 s, about 20 a minute) |
| Project page photos | no width/height, empty alt | sizes from the feed kept, alt from the title |
| CRM down, wrong token | fallback after 5 s; health degraded | none needed |

## Acceptance criteria
- [x] a lead with a tab or 2,000 emoji reaches the CRM
- [x] a replaced photo is gone from the website after the next sync
- [x] a sync of 35 photos finishes while three leads in the same minutes reach the CRM
- [x] unit tests for each fix (`tests/service`)
