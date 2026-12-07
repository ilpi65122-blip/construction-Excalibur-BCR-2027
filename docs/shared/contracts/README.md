---
owner: Geo
home: hub repo · docs/shared/contracts (synced to every repo)
readers: AI → AI
shape: contract index
gate: human sign-off per contract
---

# Contracts between the four projects

A contract is the **only** thing one project may assume about another. Each contract is its own Markdown file with a version, the fields (whitelisted), auth, error cases and the contract tests both sides run. A change to a contract is a ticket on its own, with an ADR if it breaks anything.

```
                 lead intake (POST)            showcase feed (GET, published only)
   01 WEBSITE ─────────────────────► 02 CRM ◄──────────────────────────── 01 WEBSITE
                                      ▲   │
          write API (drafts, POST)    │   │ read door (GET, token, no personal data)
   03 SMART INVOICE ──────────────────┘   └──────────────────────────────► 04 JARVIS
                                                                            │
   03 SMART INVOICE ── read door (bot health, pending drafts) ─────────────►│
   01 WEBSITE ──────── read door (site health, publish queue) ─────────────►│
                                                                            │
             proposals (draft) ──► Review gate ──► Geo GO ──► the owning project's own API
```

| Contract file | Version | Producer → Consumer | First needed by | Ticket | Status |
|---|---|---|---|---|---|
| [`crm-write-api.md`](crm-write-api.md) | v1 | Smart Invoice → CRM | Bot creating timesheets / productiebonnen | HUB-0002 | signed (Geo, 7 Dec 2026) |
| [`jarvis-read-doors.md`](jarvis-read-doors.md) | v1 | CRM, Smart Invoice, Website → JARVIS | JARVIS signals | HUB-0003 | signed (Geo, 7 Dec 2026) |
| [`crm-lead-intake.md`](crm-lead-intake.md) | v1 | Website → CRM | Website contact form | HUB-0004 | signed (Geo, 7 Dec 2026) |
| [`website-showcase-feed.md`](website-showcase-feed.md) | v1 | CRM → Website | Website showcases | HUB-0005 | signed (Geo, 7 Dec 2026) |

Every contract is written against the signed CRM data model (`construction-Exc-BCR-CRM` · `specs/data-model.md`, signed 7 December 2026) and uses the glossary code names. A contract never exposes more than the data model's *Read* and *Interfaces* lines allow.

## Rules for every contract (from the MAPEX connector contract)

1. One token per consumer, least rights, https only, tokens in server env vars only.
2. Whitelisted fields; numbers, dates and fixed choices; no free text unless the contract names it.
3. No personal data through read doors unless the signal needs it, and then only the id + display name.
4. Versioned (`v1`), backward compatible within a version.
5. Contract tests live on both sides and run in each side's `npm test`.

## Conventions shared by every contract

Each contract says only where it differs from these.

### C1 Transport

- HTTPS only (TLS 1.2+), JSON in UTF-8, `Content-Type: application/json`. A plain-HTTP request is refused by nginx, never redirected.
- Base addresses (ADR-0004): CRM `https://crm.excalibur-bcr.online/api/v1/`, Smart Invoice `https://bot.excalibur-bcr.online/api/v1/`, Website site service `https://www.excalibur-bcr.nl/api/v1/`.
- The contract version is in the path (`/api/v1/`). A breaking change is a new path (`/api/v2/`), a new contract file version, a hub ticket and an ADR; v1 keeps running until every consumer has moved.

### C2 Auth

- `Authorization: Bearer <token>`. One token per consumer per producer, named in the contract with the env var that holds it (e.g. `CRM_TOKEN_SMART_INVOICE`). Tokens are 32 random bytes, base64url; the producer stores only a SHA-256 hash and the token's scopes.
- Rotation: the producer accepts two tokens per consumer at once (current and next) so a token can be replaced without downtime. Rotate at least once a year and at once after any suspected leak.
- Tokens never appear in a URL, a log line, a commit or a chat message.

### C3 Field formats

| Kind | Format | Example |
|---|---|---|
| id | UUIDv7 string | `"0193b6a8-6f2c-7c1e-9a51-3c2f1d7e8a10"` |
| date | `YYYY-MM-DD`, Europe/Amsterdam calendar date | `"2027-03-08"` |
| datetime | ISO 8601 UTC with `Z` | `"2027-03-12T16:05:00Z"` |
| isoWeek | `YYYY-Www` (R8) | `"2027-W10"` |
| money | integer euro **cents**, field name ends in `Cents`, excl. VAT unless the field says gross | `502600` |
| quantity | **string** with exactly 2 decimals, so no float rounding crosses a door | `"95.00"`, `"-2.00"` |
| percent | string with 2 decimals | `"25.00"` |
| lang | `en` \| `nl` \| `pl` | `"nl"` |
| translated text | object with all three languages | `{"en": "...", "nl": "...", "pl": "..."}` |

Field names are the glossary / data-model code names in camelCase. A field that has no value is **absent**, never `null` and never `""`.

### C4 Strict in, tolerant out

- A producer refuses a request body with an unknown field (`400 invalid`), so nothing outside the whitelist can be sent by mistake.
- A consumer ignores response fields it does not know. Within v1 a producer may **add** optional response fields and new error codes; it may never remove or rename a field, change its type or meaning, or make an optional request field required.

### C5 Errors

Every error answer has this body and the HTTP status from the table:

```json
{ "error": { "code": "weekNotOpen", "message": "Week 2027-W10 is submitted; edit is not possible.", "requestId": "0193b6a8-...", "fields": [ { "field": "hours", "code": "tooLarge" } ] } }
```

`code` is the machine value consumers branch on; `message` is English text for logs and is never shown to an end user as is; `fields` appears only with `invalid`.

| HTTP | code | Meaning |
|---|---|---|
| 400 | `invalid` | body or query fails validation; `fields` says which |
| 401 | `unauthenticated` | token missing, unknown or revoked |
| 403 | `forbidden` | token valid but lacks the scope, or the actor may not see this record |
| 404 | `notFound` | no such record **or** the caller may not know it exists (never reveal other people's ids) |
| 405 | `methodNotAllowed` | e.g. a write on a read door |
| 409 | contract-specific state code | the record exists but its state refuses the action (e.g. `weekNotOpen`) |
| 413 | `tooLarge` | body over the contract's limit (default 64 KB) |
| 429 | `rateLimited` | over the rate limit; `Retry-After` header in seconds |
| 503 | `unavailable` | producer down or in maintenance; `Retry-After` when known |

### C6 Idempotency and retries

- Every `POST`, `PUT`, `PATCH` and `DELETE` carries `Idempotency-Key: <uuid>`. The producer stores the first answer for 24 hours and returns it again for a repeat with the same key and the same body; the same key with a different body is `409 idempotencyKeyReused`.
- Consumers retry only on network errors, `429` and `503`: at most 3 times, back-off 1 s, 4 s, 16 s (or `Retry-After`), always with the same key. They never retry `4xx` other than `429`.
- Every answer carries `X-Request-Id`; consumers log it with their own record id.

### C7 Lists and paging

`GET` lists answer `{ "items": [ ... ], "nextCursor": "..." }`. `nextCursor` is absent on the last page. Default `limit` 100, maximum 500. Where a contract offers `updatedSince=<datetime>`, items are ordered by `updatedAt` ascending, then id.

### C8 Audit

Every write through a contract is recorded in the CRM's `auditEntry` (data model R18) with the contract's `door` value. Reads through read doors are counted (per token per day), not logged per record.

### C9 Contract tests

- Each contract lists its test cases by id (`WA-01`, `JR-01`, …). Both sides implement every case that names them, in their own `npm test`.
- The JSON examples in a contract are the **fixtures**: the producer's tests check that its answer has exactly the example's fields and types; the consumer's tests run against a stub that serves the examples.
- Types on both sides are generated from the contract's field tables (ADR-0001), never shared as code.
