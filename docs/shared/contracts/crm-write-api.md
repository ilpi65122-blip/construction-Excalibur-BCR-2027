---
owner: Geo
home: hub repo · docs/shared/contracts (synced to every repo)
readers: AI → AI
shape: contract (conventions C1–C9 in README.md)
gate: human sign-off
status: signed (Geo, 7 December 2026)
version: v1 (rev. 4, HUB-0015: invoice webUrl; rev. 3, HUB-0010: corrections marked and readable, voucher order, vatRule, meaning of sent)
ticket: HUB-0002
producer: 02 CRM
consumer: 03 Smart Invoice
---

# Contract `crm-write-api` v1 — Smart Invoice writes into the CRM

## Purpose

The Smart Invoice bot turns chat messages into CRM records. It never writes CRM tables: it calls this API, and the CRM checks every rule of the data model (R9–R23) before anything is stored. The bot owns chat sessions and its own drafts only (BLUEPRINT §0). This contract is the complete list of what the bot may read and write; anything not listed is refused.

Source: CRM data model (`construction-Exc-BCR-CRM` · `specs/data-model.md`, signed 7 December 2026), section *Interfaces*, line `crm-write-api/v1`, and the *Read/Write* lines of each entity.

## Parties, address, auth

| Item | Value |
|---|---|
| Base | `https://crm.excalibur-bcr.online/api/v1/bot/` |
| Token | `CRM_TOKEN_SMART_INVOICE`, held in the Smart Invoice server env only (C2) |
| Token scopes | `bot:link`, `bot:read`, `bot:write`, `bot:documents` — no other scope may be given to this token |
| Audit door | every write is recorded with `door = bot` (data model R7, R18) |
| Rate limit | 120 requests per minute per token; PDF downloads 20 per minute |
| Body limit | 64 KB (C5) |

### Actor: who the bot speaks for

The token proves the caller is the Smart Invoice server. It does **not** say which person is chatting. Every call except `POST /links` carries the chat user as

```
X-Actor-Chat-Id: <channel>:<chat id>      e.g.  telegram:123456789
```

The CRM resolves that chat id to exactly one **actor** and applies the actor's rights. An unknown or unlinked chat id is `403 notLinked`.

| Actor kind | Resolved from | May |
|---|---|---|
| `freelancer` | `contact.chatId` of a contact of an active `freelancer` relation | read their own assignments, projects, activities, own buy rates, own entries; write their **own** timesheet entries and measurements in open weeks; confirm their **own** week; propose corrections of their **own** frozen entries; report defects on projects they are assigned to; request their **own** buy-side productiebon |
| `staff` | `user.chatId` of an active `user` with role `owner` or `manager` (field added by CRM-0003) | everything a freelancer may, for any freelancer on any project, **plus** request sell-side productiebonnen and create invoice **drafts**. Never issue an invoice, never move a week's state. |

Roles `bookkeeper` and `freelancer` users have no staff actor in v1.

## Endpoints

All paths are relative to the base. Bodies and answers use the formats in C3. Field tables are the whitelist (C4).

### Value lists used on this door

| Value | Allowed values | Where |
|---|---|---|
| `unit` | `hour`, `m2`, `m1`, `piece` | activity and buy-rate answers (data model `activity.unit`, `rateLine.unit`) |
| field error `code` in `400 invalid` | `required` (missing), `invalidFormat` (wrong type or shape, e.g. a quantity with 3 decimals or a bad date), `tooLarge` (above the limit, or more digits than a quantity holds), `tooSmall` (at or below the minimum, e.g. `hours` `"0.00"`, or text empty after trimming), `unknownField` (field not in the whitelist, C4) | `error.fields[].code` (README C5) |
| `flags` | `dayOver12h`, `weekOver60h` | timesheet read (§2) |
| `vatRule` | `standard21`, `reverseCharge`, `zero` | invoice-draft and invoice answers (§6; data model R5) |
| voucher `status` | `draft`, `confirmed`, `sent` | voucher answers (§5) |

Rules for `400 invalid`: when a body has unknown fields, only those are reported (`unknownField`), nothing else is checked; otherwise every missing required field and every bad field is reported in one answer. A malformed id in the **path** is `404 notFound`, like an unknown one (never `400`). `flags` is always present in the timesheet read, as an empty list when there is no warning (the one exception to C3's "absent, never empty").

### 1. Linking a chat to a person

A manager creates a **link code** in the CRM web app for one freelancer contact or one staff user (8 characters, `A–Z` and `2–9`, single use, valid 24 hours). The person sends it to the bot (`/start <code>`). The bot calls:

`POST /links` — scope `bot:link`; no `X-Actor-Chat-Id`.

| Request field | Type | Req | Notes |
|---|---|---|---|
| linkCode | string | yes | as typed; the CRM upper-cases and trims |
| chatId | string | yes | `<channel>:<id>`, channel `telegram` (now) or `whatsapp` (later) |

Answer `201`:

```json
{ "actor": { "kind": "freelancer", "freelancerId": "0193b6a8-0001-7000-8000-00000000000a", "displayName": "Freelancer A", "lang": "pl" } }
```

| Answer field | Type | Notes |
|---|---|---|
| actor.kind | enum(`freelancer`,`staff`) | |
| actor.freelancerId | id | freelancer only |
| actor.userId | id | staff only |
| actor.role | enum(`owner`,`manager`) | staff only |
| actor.displayName | string | relation `displayName` (freelancer) or `user.name` (staff) |
| actor.lang | lang | contact `lang` / user `lang`; the bot replies in it |

Errors: `400 invalid`; `409 linkCodeInvalid` (unknown or used); `409 linkCodeExpired`; `409 chatAlreadyLinked` (this chat id is linked to another person; the manager must unlink first).

`GET /actors/me` — the actor for `X-Actor-Chat-Id`; same answer as above with `200`. Errors: `403 notLinked`.

`DELETE /links/me` — the person ends the link (`/stop`); the CRM clears the chat id. Answer `204`.

### 2. What the actor may see

`GET /assignments?onDate=<date>` — the actor's own assignments (staff: add `freelancerId=<id>`). `onDate` optional; without it, every assignment whose `toDate` is empty or today or later.

```json
{ "items": [ { "id": "0193b6a8-0002-7000-8000-000000000001", "projectId": "0193b6a8-0003-7000-8000-000000000001", "freelancerId": "0193b6a8-0001-7000-8000-00000000000a", "fromDate": "2027-03-08" } ] }
```

Fields: `id`, `projectId`, `freelancerId`, `fromDate`, `toDate` (if set). `role` is free text and is not sent.

`GET /projects?status=<status>` — the projects the actor may work on, so a manager can pick one by name. Freelancer actor: the projects they have an assignment on today or later. Staff: every project; `status` filters (enum `order`, `active`, `completed`; default `active`). Paged per C7.

```json
{ "items": [ { "id": "0193b6a8-0003-7000-8000-000000000001", "projectNumber": "P-2027-001", "name": "Kantoorpand Utrecht", "sitePlace": "Utrecht", "status": "active", "contractor": { "id": "0193b6a8-0004-7000-8000-000000000001", "displayName": "Contractor X" } } ] }
```

Item fields are exactly those of `GET /projects/{projectId}` below; nothing more.

`GET /projects/{projectId}/freelancers?onDate=<date>` — **staff only** (freelancer actor: `403 forbidden`). The freelancers with an `assignment` on the project, so a manager can log hours or ask for a productiebon for one of them by name. `onDate` optional; without it, every assignment whose `toDate` is empty or today or later. Archived freelancers are left out.

```json
{ "items": [ { "freelancerId": "0193b6a8-0001-7000-8000-00000000000a", "displayName": "Freelancer A", "assignmentId": "0193b6a8-0002-7000-8000-000000000001", "fromDate": "2027-03-08" } ] }
```

Fields: `freelancerId`, `displayName` (relation `displayName`), `assignmentId`, `fromDate`, `toDate` (if set). Nothing else about the freelancer: no rates, no contact details, no chat id, no `role`. A freelancer never sees another freelancer's name through this door.

`GET /projects/{projectId}` — only for a project the freelancer actor has an assignment on (any date); staff: any project with status `active`, `completed` or `order`.

```json
{ "id": "0193b6a8-0003-7000-8000-000000000001", "projectNumber": "P-2027-001", "name": "Kantoorpand Utrecht", "sitePlace": "Utrecht", "status": "active", "contractor": { "id": "0193b6a8-0004-7000-8000-000000000001", "displayName": "Contractor X" } }
```

Not sent: `siteAddress`, `contractorReference`, money fields, dates. A project the actor may not see is `404 notFound`.

`GET /projects/{projectId}/activities` — the project's activities.

```json
{ "items": [ { "id": "0193b6a8-0005-7000-8000-000000000001", "code": "WALL", "name": "montage gipskartonplaten wanden", "unit": "m2" }, { "id": "0193b6a8-0005-7000-8000-000000000002", "code": "FIN", "name": "afwerking en opleveren", "unit": "hour" } ] }
```

`name` is the catalogue name in the actor's `lang`. Not sent: planned quantities and productivity.

`GET /projects/{projectId}/weeks/{isoWeek}` — the project's **regular** week register.

```json
{ "id": "0193b6a8-0006-7000-8000-000000000010", "projectId": "0193b6a8-0003-7000-8000-000000000001", "isoWeek": "2027-W10", "kind": "regular", "state": "open" }
```

Fields: `id`, `projectId`, `isoWeek`, `kind`, `state` (data model: state only, plus the keys the bot needs to address it). A week with no register yet inside the project's dates is created by the CRM on this call (R17 "created automatically"). A week outside the project's `startDate`–`endDate` is `404 notFound`.

`GET /projects/{projectId}/rates/buy?isoWeek=<isoWeek>&freelancerId=<id>` — the buy rate lines that R9 selects for that week. Freelancer actor: `freelancerId` must be their own (or absent). Staff: required.

```json
{ "isoWeek": "2027-W10", "freelancerId": "0193b6a8-0001-7000-8000-00000000000a", "agreementVersion": 1, "lines": [ { "activityId": "0193b6a8-0005-7000-8000-000000000001", "unit": "m2", "rateCents": 1800 }, { "activityId": "0193b6a8-0005-7000-8000-000000000002", "unit": "hour", "rateCents": 3800 } ] }
```

Errors: `409 rateNotFound` (R9: zero or two agreements match).

**Sell rates are not exposed.** The data model allows the bot to read them only for a productiebon, and the CRM prints them on the productiebon PDF itself (§5); the bot never needs them as numbers.

`GET /projects/{projectId}/weeks/{isoWeek}/freelancers/{freelancerId}/timesheet` — one freelancer's own timesheet and measurements in the regular week, so the bot can read back what it wrote before the person confirms.

```json
{
  "weekRegisterId": "0193b6a8-0006-7000-8000-000000000010",
  "state": "open",
  "confirmedAt": "2027-03-12T16:05:00Z",
  "confirmedVia": "bot",
  "entries": [ { "id": "0193b6a8-0007-7000-8000-000000000001", "date": "2027-03-08", "activityId": "0193b6a8-0005-7000-8000-000000000001", "hours": "8.00", "billable": true } ],
  "measurements": [ { "id": "0193b6a8-0008-7000-8000-000000000001", "activityId": "0193b6a8-0005-7000-8000-000000000001", "quantity": "95.00", "location": "2nd floor, block B" } ],
  "flags": [ "dayOver12h" ]
}
```

`confirmedAt`/`confirmedVia` only when confirmed. `flags` lists the data model's soft warnings for this timesheet: `dayOver12h`, `weekOver60h` (thresholds are CRM settings, Q6). Entry fields: `id`, `date`, `activityId`, `hours`, `billable`, `defectId` (if set), `correctsId` (only on a correction record). Measurement fields: `id`, `activityId`, `quantity`, `location` (if set), `correctsId` (only on a correction record). Correction records (§4) that landed in this week appear here with `correctsId`; they do not count for `flags`. A freelancer actor asking for another freelancer is `404 notFound`.

### 3. Writing hours and quantities (open weeks only)

All writes below need scope `bot:write` and an `Idempotency-Key` (C6). Path prefix: `/projects/{projectId}/weeks/{isoWeek}/freelancers/{freelancerId}` (regular register). Freelancer actor: `freelancerId` must be their own.

The CRM refuses every write here with `409 weekNotOpen` unless the register's `state` is `open`. Any change to a timesheet's entries or to that freelancer's measurements **clears** their `confirmedAt`, so the person confirms again (the bot tells them).

| Method and path | Body | Answer |
|---|---|---|
| `POST …/entries` | `date` (req), `activityId` (req), `hours` (req, > 0, ≤ 24.00), `billable` (no, default `true`), `defectId` (no) | `201` the entry, as in the timesheet read |
| `PATCH …/entries/{entryId}` | any of `date`, `activityId`, `hours`, `billable`, `defectId` | `200` the entry |
| `DELETE …/entries/{entryId}` | — | `204` |
| `POST …/measurements` | `activityId` (req), `quantity` (req, > 0), `location` (no, ≤ 80 chars, the only free text here) | `201` the measurement |
| `PATCH …/measurements/{measurementId}` | any of `activityId`, `quantity`, `location` | `200` the measurement |
| `DELETE …/measurements/{measurementId}` | — | `204` |
| `POST …/confirm` | — (freelancer actor only; staff gets `403 forbidden`) | `200` `{ "confirmedAt": "…", "confirmedVia": "bot" }` |

The CRM creates the `timesheet` row on the first entry. Validation, each with its own `409` code:

| Code | When |
|---|---|
| `weekNotOpen` | register not `open` (the bot offers a correction instead, §4) |
| `notAssigned` | no `assignment` of this freelancer on this project covering `date` |
| `dateOutsideWeek` | `date` not in the register's ISO week |
| `activityNotOnProject` | activity belongs to another project |
| `measurementOnHourActivity` | measurement on an activity whose `unit` is `hour` |
| `rateNotFound` | R9 finds zero or two agreements (sell, or this freelancer's buy) for the week; the week could never be submitted, so the entry is refused at once |
| `defectNotOnProject` | `defectId` belongs to another project |
| `nothingToConfirm` | confirm on a timesheet with no entries and no measurements |
| `isCorrection` | `PATCH` or `DELETE` on a correction record (one with `correctsId`). A wrong correction is fixed by another correction (§4), never edited (R19). Checked in this order: `404 notFound`, then `409 isCorrection`, then `409 weekNotOpen` |

Hours over the soft thresholds are **accepted** and appear in `flags` of the timesheet read (§2), not in the write answer, which is the entry or measurement alone (Q6). The CRM never changes a quantity or hour the bot sends; it stores it or refuses it.

### 4. Corrections of frozen weeks

`POST /corrections` — scope `bot:write`. Proposes a correcting entry under data model R19. The CRM chooses the register (today's regular week if `open`, otherwise a `correction` register) and prices it at the corrected week's rates.

| Request field | Type | Req | Notes |
|---|---|---|---|
| correctsId | id | yes | the frozen `timesheetEntry` or `measurement` |
| hours | quantity, signed | one of the two | for a timesheet entry; not `"0.00"` |
| quantity | quantity, signed | one of the two | for a measurement; not `"0.00"` |
| reason | string ≤ 200 chars | yes | free text named by R19 |

Answer `201`:

```json
{ "id": "0193b6a8-0008-7000-8000-000000000099", "entity": "measurement", "correctsId": "0193b6a8-0008-7000-8000-000000000001", "quantity": "-2.00", "weekRegisterId": "0193b6a8-0006-7000-8000-000000000012", "isoWeek": "2027-W12", "registerKind": "regular", "pricedAtIsoWeek": "2027-W10" }
```

Errors: `404 notFound` (target missing, or not the freelancer actor's own); `409 targetNotFrozen` (the target's week is not `invoiced` or `locked`: edit it in §3 instead); `409 correctionBelowZero` (the corrected total would fall below zero). A correction goes through the manager's approval of the week it lands in, like any other entry. `hours`/`quantity` is the **difference** to book; the bot computes it against `total` from the read below, so earlier corrections are counted.

`GET /corrections?correctsId=<id>` — scope `bot:read`, same visibility as `POST /corrections` (freelancer actor: own records only; staff: any). Every correction of one frozen record, so the bot can show the current total before proposing another.

```json
{ "correctsId": "0193b6a8-0008-7000-8000-000000000001", "entity": "measurement", "isoWeek": "2027-W10", "original": "95.00", "total": "93.00", "items": [ { "id": "0193b6a8-0008-7000-8000-000000000099", "quantity": "-2.00", "isoWeek": "2027-W12", "registerKind": "regular" } ] }
```

Fields: `correctsId`, `entity` (`timesheetEntry` or `measurement`), `isoWeek` (the **target's** week), `original` (the target's own hours or quantity), `total` (`original` + every correction), `items` (each correction: `id`, `hours` or `quantity`, `isoWeek` and `registerKind` of the register it landed in). No corrections yet: `items` is an empty list and `total` equals `original`. Errors: `404 notFound` as for `POST /corrections`.

### 5. Productiebon (production voucher)

`POST /vouchers` — scope `bot:documents`. Asks the CRM to generate a productiebon for one freelancer in one regular week.

| Request field | Type | Req | Notes |
|---|---|---|---|
| projectId | id | yes | |
| isoWeek | isoWeek | yes | |
| freelancerId | id | yes | freelancer actor: own id only |
| priceSide | enum(`buy`,`sell`) | yes | `sell` (for the contractor) is staff only |
| mode | enum(`perUnit`,`perHour`) | yes | which price column is shown |
| lang | lang | no | default: the recipient's `lang` (freelancer for `buy`, contractor for `sell`) |

Rules: `buy` may be requested in any week state (a preview for the freelancer to confirm); `sell` only when the week is `approved` or later (`409 weekNotApproved`), because it goes to the contractor as the basis of billing. The CRM generates the PDF in its worker; answer `202`:

```json
{ "id": "0193b6a8-0009-7000-8000-000000000001", "number": "2027-10", "status": "draft", "pdfReady": false }
```

`GET /vouchers/{voucherId}` — same shape; `pdfReady` turns `true` when generated (poll every 5 s, at most 2 minutes, then report a failure to the person).

`GET /vouchers/{voucherId}/pdf` — `200 application/pdf`; `409 pdfNotReady` before that.

`POST /vouchers/{voucherId}/confirm` — the freelancer said yes to a `buy` voucher: status `confirmed`, from `draft` **or** `sent` (the bot usually delivers the PDF first and the freelancer answers after). Confirming an already confirmed voucher changes nothing. Freelancer actor, own voucher only. Answer `200` with the voucher. (Confirming the voucher does not confirm the timesheet; the bot calls §3 `confirm` too.)

`POST /vouchers/{voucherId}/sent` — the bot reports that it delivered the PDF **to the freelancer** (buy side) or to the contractor (sell side, once delivery is switched live). It is **not** called when staff ask for a productiebon in their own chat to look at it. Body: `channel` (enum `telegram`,`whatsapp`,`email`), `sentAt` (datetime). Status becomes `sent`; on a voucher that is already `confirmed` the status stays `confirmed` and only `channel` and `sentAt` are recorded. Answer `200`. `409 pdfNotReady` before the PDF exists; a `sentAt` more than 5 minutes in the future is `400 invalid` (`tooLarge`).

Errors: `409 rateNotFound`, `409 nothingToVoucher` (no entries or measurements for that freelancer in that week).

### 6. Invoice drafts

Staff actor only (freelancer: `403 forbidden`). Scope `bot:documents`. The bot can only create **drafts**; a human issues every invoice in the CRM web app (R20), and only issuing gives a number and a PDF.

`POST /invoice-drafts`

| Request field | Type | Req | Notes |
|---|---|---|---|
| kind | enum(`sales`,`selfBilling`) | yes | |
| projectId | id | yes | |
| isoWeek | isoWeek | yes | the regular week to bill |
| freelancerId | id | `selfBilling` only | |

The bot sends **no amounts, quantities, rates or VAT rule**. The CRM builds every line from the approved week (R21), prices it by R9, applies the default `vatRule` (`reverseCharge`, R5) and adds any open correction lines for this project (R19). Answer `201`:

```json
{ "id": "0193b6a8-000a-7000-8000-000000000001", "kind": "sales", "status": "draft", "relationId": "0193b6a8-0004-7000-8000-000000000001", "projectId": "0193b6a8-0003-7000-8000-000000000001", "vatRule": "reverseCharge", "netCents": 503600, "vatCents": 0, "grossCents": 503600, "lineCount": 2, "webUrl": "https://crm.excalibur-bcr.online/#/invoices/0193b6a8-000a-7000-8000-000000000001" }
```

`webUrl` (string, absolute `https` URL, rev. 4): the page of this invoice in the CRM web app, built by the CRM from its own public origin (`CRM_PUBLIC_ORIGIN`) and its own route. It opens only after a CRM login and gives no access by itself. The bot shows it **as received** and never builds a CRM web address itself; the path is the CRM's to change. If an answer has no `webUrl` (a CRM older than rev. 4), the bot shows no link.

| Code | When |
|---|---|
| `409 weekNotApproved` | the week is not `approved` (or later) |
| `409 alreadyBilled` | a regular line with the same key exists (R21) |
| `409 nothingToBill` | no revenue (sales) or no cost for this freelancer (selfBilling) in the week |
| `409 noSelfBillingAgreement` | `selfBilling` for a freelancer without `selfBillingAgreementDate` (data model Q3); refused at draft time because such a draft could never be issued |
| `409 rateNotFound` | R9 |

`GET /invoices/{invoiceId}` — only invoices this token created. Fields as the draft answer (including `webUrl`) plus `number`, `issueDate`, `dueDate` once issued; `status` per the data model (`draft`, `issued`, `paid`, `overdue`, `credited`). Poll at most every 10 minutes.

`GET /invoices/{invoiceId}/pdf` — `200 application/pdf` once issued; `409 notIssued` before.

### 7. Defects reported from chat

`POST /projects/{projectId}/defects` — scope `bot:write`. Freelancer actor: only on a project they are assigned to.

| Request field | Type | Req | Notes |
|---|---|---|---|
| foundDate | date | yes | not in the future |
| description | string ≤ 500 chars | yes | free text named by the data model |
| activityId | id | no | |
| photoPath | string | no | the bot uploads the photo first through `POST /uploads` (`multipart/form-data`, field `file`, JPEG or PNG ≤ 10 MB, answer `{ "photoPath": "…" }`) |

Answer `201` `{ "id": "…", "status": "open" }`. `causedByFreelancerId` and the status are set by a manager in the CRM, never by the bot.

## Personal data

- Through JSON: only ids, display names, `lang`, and the fields listed above. Never IBAN, KvK, BTW, address, e-mail, phone or ID data (data model R23).
- The productiebon and invoice PDFs carry the legal details the law requires (company and recipient name, address, KvK, BTW, payee IBAN). The bot only forwards a PDF and keeps it no longer than its own draft archive allows (Smart Invoice spec SI-0001 sets the period).
- During development every PDF and message goes to sandbox recipients only (BLUEPRINT §5); a real send needs Geo's written switch.

## Fields added to the CRM data model for this contract

Two small, additive fields this contract relies on. Both were added to the data model by CRM-0003 (merged 7 December 2026):

| Field | Why |
|---|---|
| `user.chatId` (string, no) | so an owner or manager can use the bot as a **staff** actor; the data model gives the bot invoice drafts and sell-side vouchers, which only staff may ask for |
| `defect.photoPath` (string, no) | the data model says a defect is reported "from chat, with photo link", but the field list has no place for it. now `defect.photoPath` |

## Worked example (synthetic, from the data model)

Freelancer A, project `P-2027-001`, week `2027-W10`:

1. `POST /links` with code `K7M3Q9TX` → actor A, `lang: pl`.
2. `GET /assignments` → P-2027-001. `GET /projects/…/activities` → WALL (m2), FIN (hour).
3. Monday to Friday: five `POST …/entries` of `"8.00"` h on WALL. Friday: `POST …/measurements` `"95.00"` m² WALL.
4. `POST /vouchers` `priceSide: buy`, `mode: perUnit` → PDF shows 95.00 m² × € 18.00 = € 1,710.00. A says yes: `POST /vouchers/{id}/confirm`, `POST …/confirm`.
5. Manager approves W10 in the CRM. Geo in chat: "invoice W10" → `POST /invoice-drafts` `sales` → draft net `503600` (€ 5,036.00), `reverseCharge`, VAT 0. Geo issues it in the CRM; the bot fetches `/invoices/{id}/pdf`.
6. In W12, a correction: `POST /corrections` `correctsId` = the W10 measurement, `quantity: "-2.00"`, `reason: "remeasured, 93 m2"` → booked in W12, priced at W10 rates.

## Contract tests

Both sides run every case (C9). CRM: real API against a synthetic database. Smart Invoice: its client against a stub that serves this file's examples and error bodies.

| Id | Case | CRM side checks | Smart Invoice side checks |
|---|---|---|---|
| WA-01 | link with a valid code | `201`, chat id stored, code spent, audit `door = bot` | stores actor, greets in `lang` |
| WA-02 | link with used / expired code; chat already linked | `409 linkCodeInvalid` / `linkCodeExpired` / `chatAlreadyLinked` | tells the person in their language, no retry |
| WA-03 | any call with unlinked chat id | `403 notLinked` | asks for a link code |
| WA-04 | freelancer A reads B's timesheet, project or rates | `404 notFound` | — |
| WA-05 | answers carry exactly the listed fields | no `siteAddress`, IBAN, KvK, BTW, e-mail, phone, `role`, sell rates | client ignores an unknown extra field |
| WA-06 | entry in an open week | `201`, `confirmedAt` cleared | shows read-back before asking to confirm |
| WA-07 | entry in a submitted week | `409 weekNotOpen`, nothing stored | offers a correction |
| WA-08 | entry without assignment / outside week / foreign activity / measurement on hour activity | the four `409` codes | each mapped to a message in en, nl, pl |
| WA-09 | 13 h on one day | `201` with the entry as in the timesheet read (no `flags`); the next timesheet read has `flags: ["dayOver12h"]` | reads the timesheet back, warns the person, keeps the entry |
| WA-10 | same `Idempotency-Key` twice | one record, same answer; different body → `409 idempotencyKeyReused` | retries reuse the key |
| WA-11 | correction of a locked W10 measurement on W12 | booked in W12 regular register, priced at W10 (−2.00 × 28.00 = −€ 56.00 sell, −2.00 × 18.00 = −€ 36.00 buy) | — |
| WA-12 | correction of an entry in an open week | `409 targetNotFrozen` | edits instead |
| WA-24 | timesheet read of a week holding a correction; `PATCH`/`DELETE` on it | the correction has `correctsId` and is left out of `flags`; edit answers `409 isCorrection` (after `404`, before `weekNotOpen`) | shows corrections apart; never offers to edit one |
| WA-25 | second correction of the W10 measurement after a first of −2.00 | `GET /corrections` answers `original` `"95.00"`, `total` `"93.00"`, one item | sends the difference against `total`, not against `original` |
| WA-26 | voucher sent, then confirmed; voucher confirmed, then sent | both end `confirmed`; the second `/sent` only records `channel` and `sentAt` | calls `/sent` only after delivering to the freelancer, never for a staff preview |
| WA-27 | invoice-draft answer | `vatRule` is one of `standard21`, `reverseCharge`, `zero` | maps all three |
| WA-28 | invoice-draft answer and `GET /invoices/{invoiceId}` | both carry the same `webUrl`, `https`, starting with the CRM's public origin and ending with the invoice id; opening it logged out shows the CRM login | shows `webUrl` as received; with no `webUrl`, shows no link; has no setting for a CRM web address |
| WA-13 | sell voucher by a freelancer; sell voucher on an open week | `403 forbidden`; `409 weekNotApproved` | — |
| WA-14 | voucher PDF polling | `pdfReady` false → true; `409 pdfNotReady` before | stops after 2 minutes with a message |
| WA-15 | invoice draft by staff on approved W10 | lines and totals equal the worked example, `vatRule = reverseCharge`, `status = draft`, no number | never sends an amount field |
| WA-16 | second sales draft for W10; self-billing without agreement; draft by freelancer | `409 alreadyBilled`; `409 noSelfBillingAgreement`; `403 forbidden` | — |
| WA-17 | PDF of a draft invoice | `409 notIssued` | waits for issue |
| WA-18 | body with an unknown field (e.g. `rateCents` on an entry) | `400 invalid` | client cannot build such a body (types generated from this file) |
| WA-19 | any write with a token lacking the scope | `403 forbidden` | — |
| WA-20 | 121st request in a minute | `429` with `Retry-After` | backs off per C6 |
| WA-21 | staff lists active projects; freelancer lists projects | staff: every `active` project; freelancer: only projects with a current or future assignment; item fields exactly as `GET /projects/{projectId}` | manager picks a project by name |
| WA-22 | staff lists a project's freelancers | assigned, non-archived freelancers with `displayName`; no rates, contact data, chat id or `role` | manager picks a freelancer by name, then writes with that `freelancerId` |
| WA-23 | freelancer actor asks for a project's freelancers | `403 forbidden` | never offers this to a freelancer |

## Revisions

| Rev. | Ticket | Change | Compatible |
|---|---|---|---|
| v1 | HUB-0002 | first version, signed by Geo 7 December 2026 | — |
| v1 rev. 1 | HUB-0008 | `GET /projects` (list) and `GET /projects/{projectId}/freelancers` (staff only), tests WA-21–23; data model fields from CRM-0003 marked as present | yes: two new read endpoints, nothing removed or changed (C4) |
| v1 rev. 2 | HUB-0009 | value lists (`unit`, field error codes, `flags`), `400 invalid` reporting rules, WA-09 corrected to match §3 (the write answer is the entry; flags come from the timesheet read). All checked against the CRM code on main (`src/api/bot/door.ts`, `src/api/bot/reads.ts`) | yes: writes down what both sides already do; no field, endpoint or rule changed |
| v1 rev. 3 | HUB-0010 | correction records marked with `correctsId` in the timesheet read and protected by `409 isCorrection`; new read `GET /corrections?correctsId=`; voucher confirm allowed from `sent`, `/sent` after confirm keeps `confirmed`; meaning of `sent`; `vatRule` and voucher `status` values; tests WA-24–27. Built in the CRM as CRM-0036; checked against CRM main 23122c5 (`src/api/bot/corrections.ts`, `reads.ts`, `writes.ts`, `vouchers.ts`) | yes: one new read, one optional answer field, one new `409` code (C4); nothing removed |
| v1 rev. 4 | HUB-0015 | `webUrl` on the invoice-draft answer and `GET /invoices/{invoiceId}`: the CRM builds the link to its own invoice page; the bot shows it as received and no longer builds one from `CRM_WEB_URL`. Test WA-28. Checked against CRM main 86a3c49 (web app uses hash routes, invoice page `#/invoices/{id}`; `src/api/bot/invoices.ts`) | yes: one optional answer field (C4); nothing removed |

## What this unblocks

SI-0001 (parser spec + Telegram flow) and the CRM build tickets for the `/api/v1/bot/` endpoints.
