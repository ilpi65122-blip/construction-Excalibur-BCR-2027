---
owner: Geo
home: hub repo · docs/shared/contracts (synced to every repo)
readers: AI → AI
shape: contract (conventions C1–C9 in README.md)
gate: human sign-off
status: signed (Geo, 7 December 2026)
version: v1 (rev. 1, HUB-0011: rate limit per scope, ETag precision)
ticket: HUB-0005
producer: 02 CRM
consumer: 01 Website (site service)
---

# Contract `website-showcase-feed` v1 — the CRM publishes showcase projects to the website

## Purpose

A **showcase** is a finished project prepared for the website. The CRM holds the source record; the website keeps a **published copy** and serves it as static content, so the site works when the CRM is down (CLAUDE.md, website rules). Only showcases the owner has set to `published` in the CRM cross this door; in practice that happens after a JARVIS proposal and Geo's GO, or by Geo directly (BRIEF, BLUEPRINT §5: anything published on the website needs Geo).

Source: CRM data model (`construction-Exc-BCR-CRM` · `specs/data-model.md`, signed 7 December 2026), entity `showcase`: "Read: `website-showcase-feed/v1` returns only `status = published`, without contractor name unless `showContractor = true`".

## Parties, address, auth

| Item | Value |
|---|---|
| Base | `https://crm.excalibur-bcr.online/api/v1/showcases` |
| Token | `CRM_TOKEN_WEBSITE`, held in the website's site service env only (same token as `crm-lead-intake.md`, scope `showcases:read`) |
| Caller | the site service (defined in `crm-lead-intake.md`), never a browser |
| Rate limit | 30 requests per minute per token and per scope (`leads:create` and `showcases:read` are counted separately); image downloads are not counted but still need a valid token with `showcases:read` |
| Sync | every 15 minutes, plus on each website build/deploy |

## Endpoints

### `GET /showcases`

All `published` showcases, one page (the list is small; up to 200 items, no paging in v1). Supports `ETag` / `If-None-Match`: an unchanged feed answers `304` with no body. `updatedAt` is sent in whole seconds, but the ETag is computed from the exact stored times, so a second edit within the same second still changes the ETag; the site service must compare ETags (or re-read on a changed ETag), not only `updatedAt`.

```json
{
  "generatedAt": "2027-06-01T08:00:00Z",
  "items": [
    {
      "id": "0193b6a8-000c-7000-8000-000000000001",
      "updatedAt": "2027-05-30T14:20:00Z",
      "title": { "en": "Office interior, Utrecht", "nl": "Kantoorinterieur, Utrecht", "pl": "Wnętrze biurowe, Utrecht" },
      "summary": { "en": "1,200 m² of drywall and ceilings in six weeks.", "nl": "1.200 m² wanden en plafonds in zes weken.", "pl": "1200 m² ścian i sufitów w sześć tygodni." },
      "place": "Utrecht",
      "year": 2027,
      "contractorName": "Contractor X",
      "images": [ { "index": 0, "url": "https://crm.excalibur-bcr.online/api/v1/showcases/0193b6a8-000c-7000-8000-000000000001/images/0", "contentType": "image/jpeg", "width": 2400, "height": 1600, "sha256": "9f2c…" } ]
    }
  ]
}
```

| Field | Type | Notes |
|---|---|---|
| id | id | the CRM showcase id; the website's copy keeps it |
| updatedAt | datetime | changes on any edit of the showcase or its images |
| title, summary | translated text | all three languages always present (CRM refuses to publish without them) |
| place | string | |
| year | int | |
| contractorName | string | the contractor's `displayName`, **only** when `showContractor = true`; absent otherwise |
| images | list, in display order | `index`, `url`, `contentType` (`image/jpeg` or `image/webp`), `width`, `height`, `sha256` of the bytes |

Not sent: `projectId`, contractor id, `status`, any money, dates other than `year`, any freelancer data. Alt text for images is the showcase `title` in the page's language.

### `GET /showcases/{id}/images/{index}`

The image bytes (same token). `404 notFound` for a showcase that is not `published`. Images are at most 5 MB and at least 1,600 px wide (CRM checks at upload). The CRM serves no image to anyone without the token, so a withdrawn showcase's images stop being reachable at once.

## Rules on each side

**CRM**

1. Only `status = published` appears; `draft` and `withdrawn` never do. Only the `owner` role may set `published` (data model).
2. Publishing requires: all three languages of `title` and `summary`, `place`, `year`, and at least one image.
3. Images on a showcase are photos of Excalibur's real work. A generated or rendered image is never attached to a showcase (BRIEF: never present a generated image as a real project).

**Website (site service)**

1. On each sync, the website's copy becomes exactly the feed: new items are added, changed items (`updatedAt` moved) replaced, **items missing from the feed are removed** within that sync (withdrawal). Removal is also how the website learns of a `withdrawn` showcase; the feed has no tombstones.
2. Images are downloaded once per `sha256`, checked against it, and served from the website's own static files; the website never hot-links CRM image URLs to browsers.
3. If the CRM is down or answers an error, the website keeps its last good copy unchanged and reports `lastSyncStatus = failed` through `jarvis-read-doors` C1. A partial download (some images failed) does not go live; the previous copy of that showcase stays.
4. The website may not edit a showcase's text; corrections happen in the CRM.

## Errors

C5 codes. No contract-specific `409`. `304 Not Modified` is a success.

## Contract tests

| Id | Case | CRM side checks | Website side checks |
|---|---|---|---|
| SF-01 | one draft, one published, one withdrawn showcase | feed lists only the published one | — |
| SF-02 | `showContractor` false vs true | `contractorName` absent vs present | page shows the name only when present |
| SF-03 | item fields | exactly the listed fields; no `projectId`, money or freelancer data | ignores unknown fields |
| SF-04 | publish without Polish summary or without an image | refused in the CRM (`400 invalid` on the CRM's own API) | — |
| SF-05 | showcase withdrawn after it was live | gone from the feed; its image URLs `404` | removed from the site in the next sync |
| SF-06 | unchanged feed with `If-None-Match` | `304`, no body | `lastSyncStatus = notModified`, nothing rebuilt |
| SF-07 | CRM down during sync | — | last good copy stays, health `degraded`, `lastSyncStatus = failed` |
| SF-08 | image bytes do not match `sha256` | — | showcase change does not go live; old copy kept |
| SF-09 | image request without token or with a lead-only token | `401` / `403` | — |
| SF-10 | rendered site | — | every showcase page in en, nl, pl uses the feed's text; alt text = title |

## Known gap (not in v1)

The website brief (section 5) wants a day counter and phase ticks "from a real showcase project". The data model's `showcase` has no duration or phase fields, so v1 cannot carry them; the website uses static content for that section until a CRM ticket adds them and this contract gets an additive v1 field (C4).

## Revisions

| Rev. | Ticket | Change | Compatible |
|---|---|---|---|
| v1 | HUB-0005 | first version, signed by Geo 7 December 2026 | — |
| v1 rev. 1 | HUB-0011 | rate limit counted per token and per scope, image downloads uncounted but token-checked; ETag covers exact edit times while `updatedAt` stays at whole seconds. Checked against the CRM website door (`src/api/website/door.ts`, CRM-0045 in CRM PR 16) | yes: clarifies what the CRM does; nothing removed |

## What this unblocks

The website's showcase pages and section 5–6 content (Website build sprint) and the CRM's showcase editor and feed endpoint (CRM build sprint).
