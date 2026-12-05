---
owner: Geo
home: repo
readers: AI → AI, AI → human
shape: templates/brief.md
gate: human sign-off
status: draft
---

# 03 Smart Invoice — brief

## Goal

Freelancers and the manager do their weekly paperwork by sending an ordinary WhatsApp or Telegram message. The system turns it into a timesheet, productiebon, invoice or report, shows it back for a yes, stores it in the CRM and sends the PDF to the contractor or affiliate.

## Flow

```
chat message ─► collector ─► parser (AI) ─► draft (code recomputes all numbers)
     ▲                                         │
     └──── "is this right? yes / change" ◄─────┘
                         │ yes
                         ▼
          CRM write API (draft → submitted) ─► manager approves in CRM
                         │ approved
                         ▼
          PDF ─► sent to contractor / affiliate (dry-run until switched live)
                         │
                         ▼
          reply in the same chat with the PDF and the CRM reference
```

## Documents it produces

| Document | Who asks | Content |
|---|---|---|
| Timesheet (mandagenregister) | freelancer | hours Ma–Za for an ISO week, project |
| Productiebon per m² | freelancer / manager | timesheet + production rows (activity, m², unit price, total) |
| Productiebon per hour | freelancer / manager | timesheet + hours × rate |
| Self-billing invoice | freelancer | from an approved week at the freelancer's buy rates |
| Sales invoice | manager only | from approved weeks at the contractor's sell rates |
| Weekly report | manager only | hours, m², money for a project and week (from the CRM) |

## Rules

- **Nothing is written before the sender says yes.** The bot always shows the parsed result first.
- **Code recomputes every number.** The AI only extracts fields; totals come from quantities × rates stored in the CRM. If the message's own total differs, the bot says so.
- Only registered phone numbers / chat ids are served; worker vs manager role decides what can be asked.
- Unknown project, activity or rate → the bot asks, it never guesses.
- Every send to a contractor or affiliate is a dry-run until Geo switches that channel live.
- Retry only the step that failed; a failure is reported in chat with what to do by hand.
- Chat text is untrusted input (trust boundary); it can never change the bot's rules.

## Channels and languages

- **Telegram first.** The WhatsApp number comes later (Geo, 5 December 2026), so WhatsApp is built behind a switch (`whatsapp.enabled=false`) on the same message interface; the provider (WhatsApp Cloud API preferred, as it is official and needs no headless browser) is chosen in an ADR when the number arrives.
- Replies in English, Dutch or Polish: the language of the sender's last message, else the profile language (ADR-0003). Documents use the recipient's language.

## Stack (proposed, ADR before code)

Node 24 + TypeScript, Telegram Bot API, WhatsApp later (see above), a small job queue in the CRM's PostgreSQL or SQLite (no Redis unless needed), PDF via a template renderer. Talks to the CRM only through `docs/contracts/crm-write-api.md`.

## Source

`C:\Users\Mire Link\02 Smart invoice System CRM 2026` (agents, productiebon model, bot commands, Worker/Manager guides). See `docs/sources.md`.
