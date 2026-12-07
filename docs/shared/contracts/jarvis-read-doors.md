---
owner: Geo
home: hub repo · docs/shared/contracts (synced to every repo)
readers: AI → AI
shape: contract (conventions C1–C9 in README.md)
gate: human sign-off
status: signed (Geo, 7 December 2026)
version: v1 (rev. 3, HUB-0014: A16 deletions; rev. 2, HUB-0013: optional C1 lastOkSyncAt; rev. 1 HUB-0012: optional fields on A9 lines and A12, resume overlap)
ticket: HUB-0003
producers: 02 CRM, 03 Smart Invoice, 01 Website (site service)
consumer: 04 JARVIS
---

# Contract `jarvis-read-doors` v1 — what JARVIS may read

## Purpose

JARVIS computes budget, time, quality and finance signals **in code** from numbers it reads; it writes nothing into the other projects through these doors. Each of the three other projects opens one read-only door to JARVIS. Everything a JARVIS signal needs must be computable from what is listed here (data model, *JARVIS-owned*: "every measure in R16 is computable from `jarvis-read-doors/v1`"); nothing else crosses.

A JARVIS **proposal** that Geo approves (GO) is carried out through the owning project's own write API with `door = jarvisAfterGo`; that is not part of this contract and needs its own contract when the first proposal kind is built.

Source: CRM data model (`construction-Exc-BCR-CRM` · `specs/data-model.md`, signed 7 December 2026), the *Read* line of each entity and decision Q11.

## Rules for all three doors

1. **GET only.** Any other method is `405 methodNotAllowed`. No endpoint changes state, not even a "last read" marker.
2. **No personal data** (README rule 3). Never sent: IBAN, KvK, BTW, addresses, e-mail, phone, ID data, bank references, chat ids, lead names or contact details, free text of any kind (reasons, descriptions, locations, messages, roles).
3. **Freelancers are ids only.** JARVIS may see hours, quantities and pay **per freelancer id**, never a freelancer's name or bank details (Q11). Contractors, suppliers and affiliates are companies: id + `displayName`. JARVIS reports link to the CRM page of a freelancer (`https://crm.excalibur-bcr.online/freelancers/{id}`), where a logged-in user sees the name.
4. **One token per door**, all held only in the JARVIS server env (C2):

| Door | Base | Token env var (in JARVIS) | Scope |
|---|---|---|---|
| CRM | `https://crm.excalibur-bcr.online/api/v1/jarvis/` | `CRM_TOKEN_JARVIS` | `jarvis:read` |
| Smart Invoice | `https://bot.excalibur-bcr.online/api/v1/jarvis/` | `SI_TOKEN_JARVIS` | `jarvis:read` |
| Website | `https://www.excalibur-bcr.nl/api/v1/jarvis/` | `WEB_TOKEN_JARVIS` | `jarvis:read` |

5. **Pace.** JARVIS reads on a schedule (default every 15 minutes, full re-read nightly). Rate limit 60 requests per minute per door. A door that is down is itself a signal (JARVIS records it and retries next run, C6).
6. **Incremental reads.** Lists marked *incremental* accept `updatedSince` (C7). Records on these lists are never hard-deleted (data model: archived instead), except three kinds the CRM may delete: invoice **drafts** (A9; an issued invoice is never deleted, R20), costs (A10) and payments (A11). Each such delete leaves a tombstone listed by A16, so `updatedSince` on A9–A11 plus A16 misses nothing; JARVIS drops the listed ids from its copy. Timesheet entries and measurements **can** be deleted while a week is open, so they are read per week register as a full set (§A7, §A8) and replace JARVIS's copy; the CRM bumps a register's `updatedAt` whenever anything inside it changes, so JARVIS knows which weeks to re-read. A register's `updatedAt` never moves backwards, but it is stamped before the CRM's transaction commits, so a change can become visible with an `updatedAt` slightly older than the last one a reader saw: an incremental reader resumes `updatedSince` with an overlap (JARVIS uses 5 minutes) and de-duplicates by id.

## A. CRM door

All lists use C7 paging. Every item also has `id` and `updatedAt`. Money in cents, quantities as 2-decimal strings (C3).

| # | Path | Filters | Item fields | Not sent (although in the model) |
|---|---|---|---|---|
| A1 | `GET /relations` *incremental* | `kind` | `kind`, `status`; `displayName` for `contractor`, `supplier`, `affiliate` only | every other relation field; freelancer names |
| A2 | `GET /projects` *incremental* | `status` | `projectNumber`, `contractorId`, `name`, `sitePlace`, `startDate`, `endDate`, `status`, `targetMargin`, `plannedOtherCostsCents`, `plannedAvgBuyRatePerHourCents`, `budgetCents` and `hourBudget` (once fixed), `leadId` (if set) | `contractorReference`, `siteAddress` |
| A3 | `GET /activity-catalog` *incremental* | — | `code`, `name` {en,nl,pl}, `defaultUnit`, `defaultProductivity` (if set), `status` | — |
| A4 | `GET /activities` *incremental* | `projectId` | `projectId`, `catalogItemId`, `code`, `unit`, `plannedQuantity`, `plannedProductivity` (if set) | — |
| A5 | `GET /rate-agreements` *incremental* | `projectId`, `kind` | `projectId`, `kind`, `freelancerId` (buy), `version`, `validFrom`, `validTo` (if set), `lines`: [`activityId`, `unit`, `rateCents`] | — (buy rates per freelancer id are allowed, Q11) |
| A6 | `GET /assignments` *incremental* | `projectId`, `freelancerId` | `projectId`, `freelancerId`, `fromDate`, `toDate` (if set) | `role` (free text) |
| A7 | `GET /week-registers` *incremental* | `projectId`, `isoWeek`, `state` | `projectId`, `isoWeek`, `kind`, `state`, `stateChangedAt`, `timesheets`: [`freelancerId`, `confirmedAt` (if set), `confirmedVia` (if set)] | `stateChangedBy`, `rejectReason` |
| A8 | `GET /week-registers/{id}/contents` (full set, not paged) | — | `entries`: [`id`, `freelancerId`, `date`, `activityId`, `hours`, `billable`, `correctsId`, `defectId`]; `measurements`: [`id`, `freelancerId`, `activityId`, `quantity`, `correctsId`] (each optional field only if set) | `reason`, `location` |
| A9 | `GET /invoices` *incremental* | `kind`, `projectId`, `status` | `kind`, `relationId`, `projectId` (if set), `number`, `externalNumber`, `issueDate`, `dueDate` (once issued), `status`, `vatRule`, `netCents`, `vatCents`, `grossCents`, `creditsId` (if set), `lines`: [`weekRegisterId` (if set), `activityId` (if set), `freelancerId` (if set), `unit` (if set), `quantity` (if set), `rateCents` (if set), `amountCents`, `isCorrection`, `correctsWeekRegisterId` (if set)]. Lines of `purchase` invoices from a supplier or affiliate have no week, activity, unit, quantity or rate (the amount is typed from the received invoice, data model R2); freelancer purchase lines have no rate | line `description`, `pdfPath` |
| A10 | `GET /costs` *incremental* | `projectId` | `projectId`, `relationId` (if set), `category`, `date`, `amountCents`, `purchaseInvoiceId` (if set) | `description` |
| A11 | `GET /payments` *incremental* | `direction` | `direction`, `date`, `amountCents`, `invoiceId` or `costId`, `method` | `bankReference` |
| A12 | `GET /defects/summary` | `projectId` | per (`projectId`, `activityId` (if set; absent for defects reported without an activity), `status`): `count`, `reworkHours` (Σ non-billable hours of entries tagged with those defects), `oldestFoundDate` (the earliest `foundDate` in the group: an age, like A13) | single defects, `description`, `causedByFreelancerId` (data model allows counts, hours and status only) |
| A13 | `GET /leads/summary` | — | per (`kind`, `status`): `count`, `oldestCreatedAt` | every lead field (data model: count and age only) |
| A14 | `GET /audit/summary` | `date` (required) | per (`door`, `entity`, `action`): `count` | who, what, before/after |
| A15 | `GET /settings` | — | `dayHoursFlag` ("12.00"), `weekHoursFlag` ("60.00") (Q6) | everything else |
| A16 | `GET /deletions` *incremental on `deletedAt`* | `entity` | `entity` enum(`invoice`,`cost`,`payment`), `id` (the deleted record's id), `deletedAt` (datetime). `updatedSince` filters and orders on `deletedAt`, then id; the same resume overlap as rule 6 applies. Tombstones are kept at least 90 days; a reader that has not read A16 for longer does a full re-read of A9–A11 instead | who deleted it, why, and any field of the deleted record |

Example (A8):

```json
{
  "weekRegisterId": "0193b6a8-0006-7000-8000-000000000010",
  "updatedAt": "2027-03-15T09:12:44Z",
  "entries": [ { "id": "0193b6a8-0007-7000-8000-000000000001", "freelancerId": "0193b6a8-0001-7000-8000-00000000000a", "date": "2027-03-08", "activityId": "0193b6a8-0005-7000-8000-000000000001", "hours": "8.00", "billable": true } ],
  "measurements": [ { "id": "0193b6a8-0008-7000-8000-000000000001", "freelancerId": "0193b6a8-0001-7000-8000-00000000000a", "activityId": "0193b6a8-0005-7000-8000-000000000001", "quantity": "95.00" } ]
}
```

Example (A1, one freelancer and one contractor):

```json
{ "items": [ { "id": "0193b6a8-0001-7000-8000-00000000000a", "updatedAt": "2027-03-01T08:00:00Z", "kind": "freelancer", "status": "active" }, { "id": "0193b6a8-0004-7000-8000-000000000001", "updatedAt": "2027-03-01T08:00:00Z", "kind": "contractor", "status": "active", "displayName": "Contractor X" } ] }
```

**The CRM computes no signal for JARVIS.** Budget, hour budget and invoice totals are sent because they are stored snapshots / caches in the data model; revenue, cost, margin, CPI, SPI, productivity, unbilled work and cash position are computed by JARVIS from A2–A11 with the formulas of data model R13–R16. Contract test JR-10 checks JARVIS gets the worked example's numbers.

## B. Smart Invoice door

| # | Path | Answer fields |
|---|---|---|
| B1 | `GET /health` | `status` enum(`ok`,`degraded`,`down`), `version`, `channels`: [`channel` (`telegram`/`whatsapp`), `connected` bool, `lastInboundAt`, `lastOutboundAt`], `crmApi`: { `reachable` bool, `lastOkAt`, `lastErrorAt`, `lastErrorCode` (a C5 code) }, `liveSends` bool (false until Geo switches a channel live) |
| B2 | `GET /drafts/summary` | per (`kind` enum(`timesheet`,`measurement`,`voucher`,`invoiceDraft`,`correction`,`defect`), `state` enum(`awaitingConfirmation`,`awaitingCrm`,`failed`)): `count`, `oldestAt` |
| B3 | `GET /stats?date=<date>` | for that day: `messagesIn`, `messagesOut`, `parsedOk`, `parseFailed`, `confirmed`, `abandoned` (no answer in 48 h), `crmWritesOk`, `crmWritesRefused` per C5 code ([`code`, `count`]), `medianConfirmSeconds`, `modelCalls`, `modelCostCents` (AI spend, ADR-0005) |

No chat content, chat ids, person ids or names cross this door: it is about the bot's own health and backlog. Per-freelancer facts come from the CRM door.

Example (B2):

```json
{ "items": [ { "kind": "timesheet", "state": "awaitingConfirmation", "count": 3, "oldestAt": "2027-03-12T16:05:00Z" } ] }
```

## C. Website door

Served by the website's **site service** (the small server process defined in `crm-lead-intake.md`, which also relays the forms and syncs the showcase feed). The static pages have no door.

| # | Path | Answer fields |
|---|---|---|
| C1 | `GET /health` | `status` enum(`ok`,`degraded`,`down`), `buildVersion`, `builtAt`, `placeholdersInBuild` (count of `PLACEHOLDER` assets referenced; must be 0 in production), `showcaseFeed`: { `lastSyncAt` (last attempt), `lastOkSyncAt` (last attempt that ended `ok` or `notModified`; optional, absent until the first one), `lastSyncStatus` enum(`ok`,`failed`,`notModified`), `lastErrorCode` }, `leadRelay`: { `crmReachable` bool, `lastForwardOkAt`, `lastForwardFailedAt` } |
| C2 | `GET /showcases` | publish queue: per showcase `showcaseId`, `state` enum(`live`,`pendingSync`,`removed`), `liveSince`, `sourceUpdatedAt` (the feed's `updatedAt`), `imagesOk` bool |
| C3 | `GET /forms/stats?date=<date>` | per (`kind` enum(`quote`,`freelancerApplication`), `lang`): `submitted`, `forwarded`, `rejectedAsSpam`, `rejectedInvalid`, `failedCrmDown` |

"Leads waiting" is CRM data and comes from A13, not from the website (the website stores no lead, BRIEF).

## Errors

C5, plus: `400 invalid` for an unknown filter or a bad `updatedSince`; `404 notFound` for an unknown register id in A8. No `409` codes: a read door has no state to refuse.

## Contract tests

| Id | Case | Producer side checks | JARVIS side checks |
|---|---|---|---|
| JR-01 | any `POST`, `PUT`, `PATCH`, `DELETE` on each door | `405 methodNotAllowed`, nothing changed | client has no write method |
| JR-02 | wrong door's token (e.g. `SI_TOKEN_JARVIS` on the CRM) | `401 unauthenticated` | — |
| JR-03 | a freelancer in A1 | no `displayName`, no other relation field | reports show the CRM link, never a name |
| JR-04 | every list item carries exactly the listed fields | none of the *Not sent* fields, no free text, no IBAN/KvK/BTW pattern anywhere in the body (regex scan of every fixture and every live answer in the test DB) | ignores unknown fields |
| JR-05 | `updatedSince` paging over 1,200 synthetic records | ordered by `updatedAt`, id; no gaps or repeats across pages | resumes from the last `updatedAt` it stored |
| JR-06 | entry deleted in an open week | A7 register `updatedAt` moves; A8 no longer lists it | JARVIS re-reads A8 for that register and drops the entry |
| JR-07 | A12, A13, A14 with synthetic data | only counts, hours and dates (A12 `oldestFoundDate`, A13 `oldestCreatedAt`) | — |
| JR-08 | B1–B3 contain no chat id, person id or text | regex scan for digits-only chat ids, `telegram:` and `whatsapp:` | — |
| JR-09 | C1 on a build with a placeholder | `placeholdersInBuild > 0` | JARVIS raises a warning |
| JR-10 | worked example of the data model loaded in the CRM | — | JARVIS computes, for W10+W11: revenue € 10,628.00, freelancer cost € 6,842.00, other costs € 800.00, gross margin € 2,986.00, margin 28.10 %, CPI 1.39, SPI 0.84, WALL productivity 2.46 m²/h, unbilled € 5,592.00, cash € 1,142.00 |
| JR-11 | door down (connection refused / `503`) | — | records "door down" as a signal, retries next run, no crash |
| JR-12 | delete an invoice draft, a cost and a payment | each appears once in A16 with `entity`, `id`, `deletedAt`; gone from A9–A11; deleting an issued invoice is impossible | drops the three ids at the next run; margin and cash signals no longer count them |

## Revisions

| Rev. | Ticket | Change | Compatible |
|---|---|---|---|
| v1 | HUB-0003 | first version, signed by Geo 7 December 2026 | — |
| v1 rev. 1 | HUB-0012 | A9 line fields `weekRegisterId`, `activityId`, `freelancerId`, `unit`, `quantity`, `rateCents`, `correctsWeekRegisterId` marked "(if set)" (purchase invoice lines, CRM milestone 12); A12 `activityId` "(if set)"; rule 6 says incremental readers resume with an overlap (register `updatedAt` monotonic per CRM-0048 but stamped before commit). Checked against CRM main (`src/api/jarvis/routes.ts`: nulls stripped with `jsonb_strip_nulls`) | yes: the CRM already omits null fields (C3); nothing removed |
| v1 rev. 2 | HUB-0013 | C1 `showcaseFeed.lastOkSyncAt` added (optional), so a reader sees how long the feed has failed; `lastSyncAt` named as the last attempt. Website side: tokens kept as SHA-256 only (C2), `buildVersion`/`builtAt` checked at start-up (C3). Found by the JARVIS review JV-0021 | yes: a new optional field (C4) |
| v1 rev. 3 | HUB-0014 | new A16 `GET /deletions` (tombstones for deleted invoice drafts, costs and payments, kept ≥ 90 days); rule 6 names the three deletable kinds; test JR-12. Found by the CRM build thread: the CRM hard-deletes these, so a deleted cost or payment stayed in JARVIS's copy until the nightly full read | yes: one new read endpoint; nothing removed (C4) |

## What this unblocks

JV-0001 (JARVIS signal spec) and the read-door endpoints in the CRM, Smart Invoice and Website build sprints.
