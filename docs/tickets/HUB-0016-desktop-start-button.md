---
owner: Geo
home: construction-Excalibur-BCR-2027 · docs/tickets
readers: AI → AI
shape: templates/ticket.md
gate: human sign-off
status: review
labels: [project:hub, type:feature]
---

# HUB-0016 — Desktop start button

Geo, 14 Dec 2026: "build a start button for desktop".

## Expected behaviour

Geo double-clicks an icon on the PC's desktop and can use what is built so far in the browser, without typing commands.

## Actual behaviour

Each app had to be started by hand from its own repository, and the CRM had no database on this PC.

## Acceptance criteria

- [x] "Start Excalibur BCR" starts the website, CRM and JARVIS demo and opens one page with a link to each and the local CRM login.
- [x] A second start while running only opens the page. "Stop Excalibur BCR" ends only what the button started, and CRM data is kept.
- [x] The newest `main` of each app is used; without a connection the version on the PC runs.
- [x] A website form sent locally arrives in the CRM under Leads.
- [x] When something blocks the start, the window stays open and says what, in plain words.
- [x] Nothing listens outside this PC; secrets are generated and never committed.

## Decisions

- A shortcut to a small launcher, not an installable desktop app: nothing to package or sign.
- It runs from `.local/` with its own clones, so work in this checkout cannot break it.
- JARVIS shows its demo set: it has no real data to read yet. The Smart Invoice bot waits for a Telegram token.

## Files it may touch

`desktop/`, `.gitignore`, `eslint.config.js`, `README.md`, `CHANGELOG.md`, this ticket.

## Checks

Checked by hand on Geo's PC through the two desktop icons; no automated test, because it starts Windows programs.
