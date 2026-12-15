---
owner: Geo
home: repo
readers: AI → AI
shape: templates/ticket.md
gate: human sign-off
---

# WEB-0023 — A public GitHub link to the website

**Asked (Geo, 15 Dec 2026):** "i want to have a link in GitHub for this project also, to publish it", like his AI agency portal.

**Found:** this repository is private, and GitHub Pages is refused for private repositories on the current plan (HTTP 422). It stays private: it holds the business brief and the contracts.

**Built:** `npm run build:preview -- <address>` writes `dist-preview/`, the built site with its paths moved under the sub-path. It is kept out of search engines (`noindex`, no sitemap) and the forms say they do not send yet (`form.preview`). The production build does not change.

**Acceptance**
- [x] Every page, image and link works under `/excalibur-bcr-website/` (crawled in a browser: no failed request, no script error, no outside link).
- [x] The form sends nothing and says so in three languages (clicked in English).
- [x] The output holds no private data.
- [ ] Published: waits for Geo's choice of where (a separate public repository with only the built pages, or a paid GitHub plan).
