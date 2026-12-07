# WEB-0012 Showcase sync: edits in the same second

Status: done (2026-12-07)

## Why
CRM answer to WEB-0011 finding 3: the feed's `updatedAt` stays at whole seconds (contract C3), but the
feed ETag covers the exact time. The site service skipped an item when `updatedAt` matched its copy, so a
second edit within the same second never reached the site.

## Change
Each local copy stores `sourceHash`, a sha256 of the item as the feed sent it (image URLs left out).
An item is skipped only when both `updatedAt` and `sourceHash` match. Copies made before this have no
hash and are rewritten once.

## Acceptance criteria
- [x] same `updatedAt`, new ETag, changed text: the copy is replaced and the site rebuilt (unit test)
- [x] changed ETag, item unchanged: nothing rewritten, no rebuild (unit test)
