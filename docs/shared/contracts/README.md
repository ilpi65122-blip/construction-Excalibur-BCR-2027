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
   01 WEBSITE ──────── read door (leads waiting, publish queue) ───────────►│
                                                                            │
             proposals (draft) ──► Review gate ──► Geo GO ──► the owning project's own API
```

| Contract file (to write) | Producer → Consumer | First needed by |
|---|---|---|
| `crm-lead-intake.md` | Website → CRM | Website contact form |
| `website-showcase-feed.md` | CRM → Website | Website showcases |
| `crm-write-api.md` | Smart Invoice → CRM | Bot creating timesheets / productiebonnen |
| `jarvis-read-doors.md` | CRM, Smart Invoice, Website → JARVIS | JARVIS signals |

Rules for every contract (from the MAPEX connector contract):

1. One token per consumer, least rights, https only, tokens in server env vars only.
2. Whitelisted fields; numbers, dates and fixed choices; no free text unless the contract names it.
3. No personal data through read doors unless the signal needs it, and then only the id + display name.
4. Versioned (`v1`), backward compatible within a version.
5. Contract tests live on both sides and run in each side's `npm test`.
