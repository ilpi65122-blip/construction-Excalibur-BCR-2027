---
owner: Geo
home: repo
readers: AI → AI
shape: templates/ticket.md
gate: human sign-off on the PR
---
# WEB-0022 — Public preview link on GitHub Pages

- **Asked by**: Geo, 2026-12-15: a GitHub link to publish the site, like his other project's Pages link. He chose a separate public preview repo (code stays private).
- **Repo**: `ilpi65122-blip/excalibur-bcr-preview` holds only the built site; URL https://ilpi65122-blip.github.io/excalibur-bcr-preview/.
- **Files**: `scripts/build-pages.mjs`, `package.json` (`build:pages`), `.gitignore`.

## Acceptance criteria
1. `npm run build:pages` writes `dist-pages/` where every root-absolute URL (HTML attributes, srcset, CSS url(), the language redirect) starts with `/excalibur-bcr-preview/`.
2. Every page carries `noindex, nofollow` (preview; the real site is www.excalibur-bcr.nl). `.nojekyll` is present so `_astro/` is served.
3. Served under the sub-path, the home page in en/nl/pl and Contractors load with no 4xx and no page errors.

## Refresh
`npm run build:pages`, then copy `dist-pages/` over the preview repo's files and push to its `main`.
