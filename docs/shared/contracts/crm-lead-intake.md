---
owner: Geo
home: hub repo · docs/shared/contracts (synced to every repo)
readers: AI → AI
shape: contract (conventions C1–C9 in README.md)
gate: human sign-off
status: signed (Geo, 7 December 2026)
version: v1 (rev. 1, HUB-0011: rate limit per scope, tabs allowed)
ticket: HUB-0004
producer: 02 CRM
consumer: 01 Website (site service)
---

# Contract `crm-lead-intake` v1 — website forms become CRM leads

## Purpose

The website has two forms: **Request a quote** (contractors) and **Work with us** (freelancers). Each submission becomes one `lead` in the CRM. The website stores no lead data (BRIEF); the CRM is the only home of a lead from the first second.

Source: CRM data model (`construction-Exc-BCR-CRM` · `specs/data-model.md`, signed 7 December 2026), entity `lead`: "Write: `crm-lead-intake/v1` (create only)".

## The site service (website side)

A token can never sit in a browser (README rule 1), so the static website gets one small server process, the **site service**, on the same VPS behind nginx at `https://www.excalibur-bcr.nl/api/`. It:

1. receives the two forms from the browser,
2. checks them and filters spam,
3. forwards each valid one to the CRM with this contract, holding the token in its env,
4. keeps **nothing**: no database, no file, no log line with form contents (only counts, request ids and error codes),
5. also syncs the showcase feed (`website-showcase-feed.md`) and serves the website's JARVIS door (`jarvis-read-doors.md` §C).

The browser ↔ site service part is website-internal and not part of this contract; the rules for it are listed under *Website side obligations* so both sides agree on what reaches the CRM.

## Parties, address, auth

| Item | Value |
|---|---|
| Endpoint | `POST https://crm.excalibur-bcr.online/api/v1/leads` |
| Token | `CRM_TOKEN_WEBSITE`, held in the site service env only (C2) |
| Token scopes | `leads:create` (and `showcases:read` for the showcase feed); nothing else |
| Audit door | `door = website` (data model R7) |
| Rate limit | 30 requests per minute per token and per scope (`leads:create` and `showcases:read` are counted separately); image downloads are not counted but still need a valid token with `showcases:read` |
| Body limit | 16 KB |
| Idempotency | `Idempotency-Key` required (C6); the site service makes one per form submission |

## Request

| Field | Type | Req | Rules |
|---|---|---|---|
| kind | enum(`quote`,`freelancerApplication`) | yes | which form |
| name | string | yes | 1–120 chars after trimming |
| email | string | yes | ≤ 254 chars, one `@`, a domain with a dot; stored lower-case |
| phone | string | no | ≤ 32 chars, digits, spaces, `+`, `-`, `(`, `)` only |
| companyName | string | no | ≤ 160 chars |
| message | string | no | ≤ 2,000 chars; the only free text this contract allows (data model) |
| lang | lang | yes | the language of the page the form was on (`/en/`, `/nl/`, `/pl/`) |

Every other field is refused (`400 invalid`, C4). Control characters other than line breaks and tabs are refused; HTML is stored as plain text and never rendered as HTML by the CRM.

Example:

```json
{ "kind": "quote", "name": "Jan de Vries", "email": "jan@example.nl", "phone": "+31 6 1234 5678", "companyName": "Bouwbedrijf Voorbeeld BV", "message": "Drywall and ceilings for an office of 1,200 m2 in Utrecht, start April.", "lang": "nl" }
```

(Synthetic data; `example.nl` is a reserved test domain.)

## Answer

`201`:

```json
{ "leadId": "0193b6a8-000b-7000-8000-000000000001", "receivedAt": "2027-03-08T10:15:02Z" }
```

The CRM creates the lead with `status = new`. Nothing else about the lead (status, who handles it) is ever returned to the website.

## Errors

C5 codes only; no contract-specific `409`:

| HTTP | code | Site service does |
|---|---|---|
| 400 | `invalid` | shows the field errors in the page's language; does not retry |
| 401 / 403 | `unauthenticated` / `forbidden` | shows the fallback message (below), raises its health to `degraded` (JARVIS sees it) |
| 413 | `tooLarge` | shows "message too long" |
| 429 / 503 / network | `rateLimited` / `unavailable` | retries per C6 for at most **10 seconds** in total while the visitor waits; then the fallback message |

**Fallback message** (CRM unreachable): "We could not send your message. Please e-mail us at … or call …", in the page's language, with the contact details from the website's own content. The form contents stay in the visitor's browser (the form is not cleared) and are **not** stored on the server.

## Website side obligations

- Two browser endpoints on the site service: `POST /api/forms/quote` and `POST /api/forms/freelancer`; same-origin only (no CORS headers), `Content-Type: application/json`.
- Spam filter before anything reaches the CRM, without third-party scripts (privacy): a hidden honeypot field must be empty; the form must have been open at least 3 seconds; at most 5 submissions per IP per hour. A rejected submission gets the same "thank you" page as a real one (so bots learn nothing) and is only counted (`jarvis-read-doors` C3 `rejectedAsSpam`).
- The site service maps the form to exactly the request fields above; `kind` and `lang` come from the endpoint and page, never from the visitor.
- Each form shows a short privacy notice with a link to the privacy page; no consent checkbox is needed for answering a request the visitor made.
- No confirmation e-mail to the visitor in v1 (BLUEPRINT §5: nothing is sent to outside people until Geo switches it on).

## CRM side obligations

- Store the lead exactly as received (after trimming and lower-casing the e-mail); never enrich it from outside sources.
- Same `Idempotency-Key` within 24 h → the same `leadId`, no second lead (C6).
- The CRM may tell its own users about a new lead (its own feature, not part of this contract).
- Leads are personal data: kept per the CRM's retention rule (CRM spec), counted only through `jarvis-read-doors` A13.

## Contract tests

| Id | Case | CRM side checks | Website side checks |
|---|---|---|---|
| LI-01 | valid `quote` and valid `freelancerApplication` | `201`, lead stored with `status = new`, `door = website`, `lang` as sent | maps form → body exactly; `kind`/`lang` from endpoint/page |
| LI-02 | each field over its limit; bad e-mail; phone with letters | `400 invalid` with the right `fields` | shows the field message in en, nl, pl |
| LI-03 | unknown field (e.g. `status`, `source`) | `400 invalid` | site service cannot send it (types generated from this file) |
| LI-04 | same `Idempotency-Key` twice | one lead, same `leadId` | one key per submission, reused on retry |
| LI-05 | token without `leads:create`; no token | `403` / `401` | health → `degraded` |
| LI-06 | CRM down | — | retries ≤ 10 s, then fallback message; nothing written to disk (test asserts no file or DB write) |
| LI-07 | honeypot filled; form sent after 1 s; 6th submission in an hour from one IP | — | not forwarded, "thank you" page, counted as spam |
| LI-08 | answer body | only `leadId`, `receivedAt` | ignores unknown fields |
| LI-09 | message containing `<script>` | stored as plain text; CRM page shows it escaped | — |
| LI-10 | 31st request in a minute | `429` with `Retry-After` | backs off within the 10 s budget |

## Revisions

| Rev. | Ticket | Change | Compatible |
|---|---|---|---|
| v1 | HUB-0004 | first version, signed by Geo 7 December 2026 | — |
| v1 rev. 1 | HUB-0011 | rate limit counted per token and per scope, image downloads uncounted; tabs stay accepted in lead fields. Checked against the CRM website door (`src/api/website/door.ts`, CRM-0045 in CRM PR 16) | yes: clarifies what the CRM does; nothing removed |

## What this unblocks

The website's contact and freelancer forms (Website build sprint) and the CRM's lead intake endpoint and lead list (CRM build sprint).
