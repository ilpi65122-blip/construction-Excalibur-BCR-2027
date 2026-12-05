---
owner: Geo
home: repo
readers: AI → AI, AI → human
shape: templates/brief.md
gate: human sign-off
status: draft
---

# 02 CRM — brief

## Goal

The single source of truth for Excalibur BCR's business: who we work for, who works for us, what was agreed, what was done each week, what was invoiced, what was paid, and what is left as margin.

## Modules (first release)

1. **Relations** — contractors, freelancers (KvK, BTW, IBAN stored encrypted, VCA/ID expiry dates), suppliers, affiliates; contacts per relation.
2. **Order intake** — new project: contractor, site, project number, scope per activity (quantity + unit), start/end, budget, target margin. Leads from the website land here first.
3. **Rate agreements** — sell rates (contractor) and buy rates (per freelancer) per activity, per hour or per m², with validity dates. Rates are versioned; old weeks keep old rates.
4. **Team** — which freelancers work on which project, from when to when.
5. **Weekly register** — per ISO week per project: timesheet (hours per freelancer per day) and measurements (m² per activity). Source: manual entry or Smart Invoice. Week is *open → submitted → approved → invoiced → locked*.
6. **Invoices** — outgoing (contractor, from approved weeks: per m² or per hour), incoming / self-billing (freelancers, from the same approved weeks at buy rates), purchase invoices (suppliers, affiliates). PDF generation; numbering per year.
7. **Costs and payments** — costs per project (materials, equipment, transport, affiliate fees); payments in/out linked to invoices; overdue list.
8. **Project finance view** — budget, revenue earned, cost, margin, hours vs hour budget, m² vs plan, invoiced vs earned, paid vs invoiced.
9. **Users and roles** — owner/admin, manager, bookkeeper (read + export), freelancer (own data only, later).
10. **Doors for other projects** — a write API for Smart Invoice (create draft timesheet/measurement/invoice), a read-only door for JARVIS, a lead endpoint and a showcase feed for the website.

## Behaviour that matters

- Every amount is computed from stored quantities × stored rates; totals are never typed in.
- A locked week cannot change; a correction is a new correcting entry (append-only money).
- Every write records who, when and through which door (web, bot, JARVIS-after-GO).
- Exports for the accountant (CSV/UBL) instead of bookkeeping inside the CRM.

## Stack (proposed, ADR before code)

As in the owner's Bellangio CRM: Node 24, TypeScript strict, npm workspaces, Fastify API validated against `specs/openapi.json`, React + Vite web client, worker for PDFs and mail, PostgreSQL with append-only checksummed migrations, domain commands as the only write path. Single tenant (Excalibur BCR) at first, but tenant id on every table so RLS can be switched on.

## Source

`C:\Users\Mire Link\100- CRM ronif` for structure, `C:\Users\Mire Link\02 Smart invoice System CRM 2026` (`PRODUCTIEBON-PLAN.md`, `PROJECT-MANAGER-PLAN.md`) for the construction data. See `docs/sources.md`.
