---
owner: Geo
home: hub repo · docs/shared (synced to every repo)
readers: AI → AI, AI → human
shape: templates/brief.md
gate: human sign-off
status: draft — waiting for Geo's sign-off
---

# Brief — Excalibur BCR Construction Company Management

## Goal

Let Excalibur BCR **present itself professionally** (public website) and keep its **activity management in control** in the background (CRM, Smart Invoice, JARVIS), so every construction job is delivered on time, on quality, and **at a profit**.

## Who it is for

| Person | Uses | Wants |
|---|---|---|
| Owner / team leader of Excalibur BCR | CRM, JARVIS, Smart Invoice (manager role) | See per project: budget vs spent, hours vs m², what is invoiced and paid, early warnings |
| Big contractor (client) | Website, receives invoices / productiebonnen / reports | Reliable team, clear weekly paperwork |
| Freelancer (subcontractor) | Smart Invoice bot (worker role), website "work with us" | Log hours and m² by chat, get paid correctly and on time |
| Affiliate / supplier | Receives reports or purchase invoices | Correct paperwork |

## The business model (the money flow)

```
 BIG CONTRACTOR ──(pays per hour or per m²)──► EXCALIBUR BCR ──(pays per hour or per m²)──► FREELANCERS
                                                    │
                                                    ├──► suppliers (materials, equipment)
                                                    ├──► affiliates (partner companies, commissions)
                                                    └──► MARGIN (what is left)
```

Per project the CRM stores two rate agreements:

- **Sell rate** (contractor → Excalibur): `€/hour` or `€/m²` per activity (e.g. "montage gipskartonplaten wanden — €/m²").
- **Buy rate** (Excalibur → freelancer): `€/hour` or `€/m²` per freelancer per activity.

Core formulas (computed by code, never by a model):

| Measure | Formula |
|---|---|
| Revenue earned (week) | Σ m² realised × sell €/m²  +  Σ billable hours × sell €/hour |
| Freelancer cost (week) | Σ hours × buy €/hour  +  Σ m² × buy €/m² |
| Gross margin | revenue earned − freelancer cost − supplier/affiliate costs |
| Budget (from contract) | agreed quantity × sell rate (fixed with the big contractor) |
| Hour budget | (budget × (1 − target margin) − planned other costs) ÷ average freelancer €/hour |
| Productivity | m² realised ÷ hours worked, per activity, vs planned m²/hour |
| Cost performance (CPI) | revenue earned to date ÷ cost to date (< 1 = losing money) |
| Schedule performance (SPI) | m² realised to date ÷ m² planned to date (< 1 = late) |
| Unbilled work | revenue earned − invoiced to contractor ("working more than we cash") |
| Cash position | paid by contractors − paid to freelancers/suppliers/affiliates |

## What done looks like (first release of each project)

1. **Website**: live, fast on a phone, scroll-driven 3D story, services, showcases, contact form that creates a lead in the CRM.
2. **CRM**: a project can go from order intake → rates → weekly timesheets and m² → outgoing invoice → payment received → freelancer paid, with the margin shown at every step.
3. **Smart Invoice**: a freelancer sends one chat message and gets back a correct productiebon or invoice PDF to confirm; on "yes" it lands in the CRM and goes to the contractor.
4. **JARVIS**: a weekly report per project (budget, time, quality, finance) and instant warnings when a threshold is crossed, each with the numbers behind it.

## Out of scope (for now)

Payroll for employees, bookkeeping/VAT filing (export to the accountant instead), automatic takeoff of m² from drawings (possible later, human-confirmed), payment provider integration.

## Sources

The owner's existing working projects are the model for the CRM, Smart Invoice and JARVIS (see `docs/shared/sources.md`). The website follows the structure of a reference video (see `BRIEF.md` in the hub repo).
