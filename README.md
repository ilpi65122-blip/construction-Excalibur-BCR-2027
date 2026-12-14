# Excalibur BCR — Website and hub

Excalibur BCR is a construction team leader: it takes jobs from big contractors, staffs them with its own freelancers and keeps the margin. Its software is four separate, connected projects, each in its own repository:

| # | Project | Repository | Address |
|---|---|---|---|
| 01 | Website + **hub** (this repo) | [construction-Excalibur-BCR-2027](https://github.com/ilpi65122-blip/construction-Excalibur-BCR-2027) | www.excalibur-bcr.nl |
| 02 | CRM | [construction-Exc-BCR-CRM](https://github.com/ilpi65122-blip/construction-Exc-BCR-CRM) | crm.excalibur-bcr.online |
| 03 | Smart Invoice | [construction-Exc-BCR-SmartSys-Inv](https://github.com/ilpi65122-blip/construction-Exc-BCR-SmartSys-Inv) | bot.excalibur-bcr.online |
| 04 | JARVIS | [construction-Exc-BCR-JARVIS](https://github.com/ilpi65122-blip/construction-Exc-BCR-JARVIS) | jarvis.excalibur-bcr.online |

This repo is the hub: the shared blueprint, standard, glossary, contracts, templates and agents are edited here and copied to the others with `scripts/sync-shared.ps1`.

Start with [CLAUDE.md](CLAUDE.md), then [docs/shared/BLUEPRINT.md](docs/shared/BLUEPRINT.md), [docs/shared/STANDARD.md](docs/shared/STANDARD.md) and [BRIEF.md](BRIEF.md).

To run the website, CRM and JARVIS demo on a Windows PC with one double-click, see [desktop/README.md](desktop/README.md).

Status: blueprint only — no application code yet.
