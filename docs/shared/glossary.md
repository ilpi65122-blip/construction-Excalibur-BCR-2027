---
owner: Geo
home: hub repo · docs/shared (synced to every repo)
readers: AI → AI
shape: glossary (term · meaning · code name)
gate: human sign-off
status: signed (Geo, 7 December 2026, with CRM-0001)
---

# Glossary — the correctness contract

Two agents that never meet can only share what is written here. Use these names in code, specs, UI keys and chat replies. A new term is added here in the same ticket that introduces it.

| Term | Meaning | Code name |
|---|---|---|
| Excalibur BCR | The company; the team leader / intermediary | `company` |
| Big contractor | Client who gives Excalibur a job (hoofdaannemer) | `contractor` |
| Freelancer | Self-employed worker hired by Excalibur per project (ZZP'er) | `freelancer` |
| Affiliate | Partner company that receives a share, commission or report | `affiliate` |
| Supplier | Seller of materials or equipment | `supplier` |
| Project | One job for one contractor at one site | `project` |
| Order intake | Registering a new job: contractor, site, scope, rates, dates | `order` |
| Activity | A line of work with a unit, e.g. "montage gipskartonplaten wanden" | `activity` |
| Unit | `hour` or `m2` (also `m1`, `piece` if needed) | `unit` |
| Sell rate | Price Excalibur charges the contractor per unit of an activity | `sellRate` |
| Buy rate | Price Excalibur pays a freelancer per unit of an activity | `buyRate` |
| Rate agreement | The set of sell or buy rates valid for a project and period | `rateAgreement` |
| Budget | Contract value agreed with the contractor | `budget` |
| Hour budget | Max freelancer hours the budget can pay while keeping the target margin | `hourBudget` |
| Target margin | Margin % Excalibur aims for on a project | `targetMargin` |
| Timesheet / mandagenregister | Hours per freelancer per day for one ISO week | `timesheet` |
| Measurement | m² (or other unit) realised per activity in one ISO week | `measurement` |
| Productiebon | Weekly production voucher: timesheet + production table (qty × unit price), per m² or per hour | `productionVoucher` |
| Outgoing invoice | Excalibur → contractor | `salesInvoice` |
| Incoming invoice | Freelancer/supplier/affiliate → Excalibur | `purchaseInvoice` |
| Self-billing invoice | Invoice Excalibur prepares on behalf of a freelancer (as the Beent bot does) | `selfBillingInvoice` |
| Cost | Any money out that is not a freelancer invoice | `cost` |
| Payment | Money in or out, linked to an invoice | `payment` |
| Snag / defect | Quality issue found on site; costs rework hours | `defect` |
| Signal | A number JARVIS computes (CPI, SPI, margin, productivity…) | `signal` |
| Warning | A signal that crossed a threshold, with the evidence | `warning` |
| Proposal | An action JARVIS suggests; needs a human GO | `proposal` |
| Showcase | A finished project published on the website | `showcase` |
| ISO week | Week numbering used on every timesheet and productiebon (`2026-W23`) | `isoWeek` |
| Relation | Any outside party: contractor, freelancer, supplier or affiliate | `relation` |
| Contact | A person at a relation | `contact` |
| Lead | A quote request or freelancer application from the website, before it becomes a project or freelancer | `lead` |
| Rate line | One activity's price inside a rate agreement | `rateLine` |
| Assignment | A freelancer placed on a project for a period (the team) | `assignment` |
| Week register | Everything for one project in one ISO week, with its state | `weekRegister` |
| Timesheet entry | Hours of one freelancer on one day on one activity | `timesheetEntry` |
| Invoice line | One billed quantity × rate on an invoice | `invoiceLine` |
| User | A person who logs in to the CRM, with a role | `user` |
| Audit entry | Append-only record of who changed what, when and through which door | `auditEntry` |
| Correction | A signed entry that fixes a frozen week, booked in a later week at the old week's rates | `correctsId` / `isCorrection` |
| Activity catalogue item | One entry in the company-wide list of activities, named in en/nl/pl | `activityCatalogItem` |
| Self-billing agreement | The signed agreement that lets Excalibur issue invoices on a freelancer's behalf | `selfBillingAgreementDate` |
| Door | The way a write arrived: web, bot, website, JARVIS after GO, import | `door` |
| Invoice | The common shape of sales, self-billing and purchase invoices | `invoice` |
| Credit invoice | An issued invoice with negative lines that cancels (part of) an earlier one | `creditsId` |
| VAT rule | How VAT is applied on an invoice: 21 %, reverse-charged (btw verlegd), or zero | `vatRule` |
| Tenant | The company whose data a row belongs to (today only Excalibur BCR) | `tenantId` |
| Correction register | A week register that holds only correcting entries | `weekRegister.kind = correction` |
| Confirmation | A freelancer's "yes" on their own week's timesheet | `confirmedAt` |
