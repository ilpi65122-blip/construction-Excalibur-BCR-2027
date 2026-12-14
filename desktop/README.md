# Desktop button (Geo's PC)

Two icons on the Windows desktop: **Start Excalibur BCR** and **Stop Excalibur BCR** (HUB-0016). Start brings up the website, the CRM and the JARVIS demo on this PC and opens a page with a link to each. This is a local trial, not the server setup (`deploy/`).

Install, or update after a change in this folder:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File desktop\install.ps1
```

Needs Node 24, git with access to the repos, and the PostgreSQL 18 program files. The installer copies those from `%USERPROFILE%\Bellangio-local\pgsql`; on another PC put `bin`, `lib` and `share` in `.local\pgsql` first.

| What | Where |
|---|---|
| Website, with its form service behind `/api/` | http://localhost:4329/en/ (service 4332) |
| CRM screens, with the CRM behind `/api/` | http://localhost:4330/ (CRM 4331) |
| JARVIS demo, synthetic data, no login | http://127.0.0.1:4004/ |
| PostgreSQL, databases `excalibur_crm` and `jarvis_demo` | 127.0.0.1:5442 |

- Everything made at run time is in `.local/` (git-ignored): the installed launcher, own clones of each `main`, the database, `logs/`, and `settings.json` with generated secrets. **Deleting `.local/` deletes the local CRM data.**
- Each start fetches `main` and rebuilds an app only when it changed. Without a connection, or when a new version does not build, the previous version runs.
- Servers listen on this PC only. CRM mail stays in dry-run. Stop ends only the programs the button started.
- The Smart Invoice bot is not included: it needs a Telegram bot token.
- `make-icons.mjs` remakes the icons when the logo changes.
