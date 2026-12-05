---
owner: Geo
home: repo
readers: AI → AI, AI → human
shape: templates/brief.md
gate: human sign-off
status: draft
---

# 04 JARVIS — brief

## Goal

A supervisor that reads everything about the projects, freelancers and contractors, and tells Excalibur BCR early and with evidence when a project is drifting out of profit, out of time, out of quality or out of cash — then proposes what to do. A person decides.

## What it watches (signals, computed in plain code)

| Area | Signals | Example warning |
|---|---|---|
| **Budget** | margin to date vs target; CPI; freelancer hours vs hour budget; cost to complete | "Glashaven: 71 % of hour budget used at 52 % of m² — at this pace margin ends at 4 % instead of 18 %." |
| **Time** | SPI; m² per week vs plan; productivity m²/hour per activity and per freelancer; forecast end date | "Week 23: 228 m² of 400 planned. Forecast end +2 weeks." |
| **Paying too many hours** | hours paid vs m² realised × planned hours/m²; freelancer invoice hours vs timesheet hours | "Freelancer X invoiced 48 h, timesheet shows 40 h." |
| **Cashing less than we work** | revenue earned − invoiced (unbilled); approved weeks not invoiced after N days | "€ 3,420 of approved work not invoiced for 9 days." |
| **Finance** | overdue receivables; payables due; cash position per project and total | "Contractor Y: 2 invoices overdue, € 8,100." |
| **Quality** | open defects; rework hours share; contractor complaints | "Rework is 9 % of hours on project Z this month." |
| **Website** | showcases ready to publish; leads not answered within 48 h | "New quote request waiting 3 days." |

Thresholds live in a config file per project, edited by Geo, never hard-coded.

## What it produces

- **Weekly report** per project and a company summary (Monday morning).
- **Instant warnings** when a threshold is crossed, with the numbers and a link to the CRM record.
- **Proposals** (draft only): publish a showcase, send a payment reminder, query a freelancer invoice, re-plan crew size. Each proposal parks at a **Review gate**; nothing is written, sent or published until Geo presses GO.

## Rules

- **Read-only doors** into CRM, Smart Invoice and Website: one token per app, whitelisted fields, least rights, no personal data beyond what the signal needs.
- Numbers come from code; the model writes the explanation and the proposal text, and must cite the record ids.
- An independent reviewer checks each report before the gate; a failing report goes back once.
- Every step logged (durable run, resumable); failures visible with a manual path.
- Outside text (chat messages, e-mails) is untrusted and fenced.
- No small/cheap model for judgement (rule 3).

## Stack (proposed, ADR before code)

Node 24 + TypeScript service with a scheduler, its own small store for runs and signals, the agent SDK of the chosen model provider, report rendering to Markdown/PDF and delivery to Geo by e-mail or Telegram. Pattern from MAPEXX (`docs/sources.md`).

## Depends on

The CRM data model and its read-only door must exist first. JARVIS is built last; its signal formulas can be specified and tested on synthetic data in parallel.
