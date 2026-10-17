# Verification

This document records the actual results from the initial
implementation, in skeleton mode, on macOS with Node 24.12.0 and
Astro 7.4.0. Everything below was run from the repository root with
`npm install` already completed.

The shipped state is **skeleton mode** (the default in
`src/site.config.ts`): no authored content, no GitHub snapshot, no
deployment credentials, no network access from the build.

## Summary

| Check                                        | Result           | Notes                                                                |
|----------------------------------------------|------------------|----------------------------------------------------------------------|
| `npm run check`                              | **0 errors**     | `astro check` + `tsc --noEmit -p tsconfig.scripts.json`              |
| `npm test` (unit, vitest)                    | **79 / 79 pass** | URL base, rules, views, snapshot schema, sanitizers, calendar, schemas, sync-core |
| `npm run test:integration` (vitest)          | **15 / 15 pass** | Fixture-driven Astro builds across all acceptance categories         |
| `npm run test:e2e` (Playwright, chromium)   | **16 / 16 pass** | Browser smoke tests against the content-mode fixture build           |
| `npm run build`                              | **succeeds**     | `content:validate` + `astro sync --force` + `astro build`              |
| Skeleton `dist/` size                        | **68 KB total**  | See detailed breakdown below                                       |
| Skeleton emitted raster images / PDFs        | **0 / 0**        | No authored assets in skeleton mode                                  |
| CI workflow                                  | configured, gated| `ci.yml` runs on push/PR; `deploy.yml` is `workflow_dispatch` only   |
| Deployment to a real GitHub Pages repo        | **not run**      | Destination repo intentionally unconfirmed; see `docs/deployment.md` |

## Skeleton mode output (default shipped state)

```
dist/   68 KB total
├── index.html          10 319 bytes   ( 2 029 gz)
├── projects/index.html  4 565 bytes   ( 1 324 gz)
├── research/index.html  4 818 bytes   ( 1 377 gz)
├── experience/index.html 7 133 bytes   ( 1 571 gz)
├── 404.html             3 159 bytes   ( 1 277 gz)
├── robots.txt           1×             (  skeleton-friendly disallow)
├── sitemap.xml          1×             (  four static routes)
├── favicon.svg          1×
├── .nojekyll            1×
└── _astro/ProfileLayout.BCnTXfGg.css
                        15 065 bytes   ( 3 421 gz)
```

**No raster images, no PDFs, no authored assets** are emitted in
skeleton mode. The only emitted asset is a single CSS bundle. Each HTML
page is under 11 KB raw / 2 KB gzipped, well below the proposed 30 KB
JS / 30 KB CSS / 500 KB first-load budgets from the plan. (There is no
client JS in the default skeleton build: the projects filter is content
mode only.)

`dist/index.html` markers (verified by a small Python grep against
the emitted HTML):

- `<meta name="robots" content="noindex, nofollow">` present.
- "Skeleton preview" banner present.
- 44 `aria-hidden="true"` instances on placeholder shapes and
  decorative icons.

## Content mode (tested via the integration and e2e suites)

`tests/integration/fixture-build.test.ts` and `tests/e2e/smoke.spec.ts`
build a content-mode fixture (published projects Alpha Pipeline /
Beta Tooling / Epsilon Demo, draft Gamma Draft, two experience records,
one research record, a profile with avatar and CV) into `./dist` and
exercise the full acceptance matrix.

- `index.html` contains the published profile name, the README intro,
  the two pinned projects (Alpha Pipeline, Beta Tooling), and the
  research preview. The Overview's "Pinned work" section only shows
  records with `featured: true`; the full listing at `/projects/`
  shows all three published records, never drafts, and never archived
  records.
- `robots.txt` switches to `Allow: /` and a `Sitemap:` entry.
- `<link rel="canonical" …>` is present in content mode and absent in
  skeleton mode.
- The `publishedGlob` loader keeps draft and archived records out of
  the content store, so their images are not emitted into `./dist`.
  The asset-emission integration test copies a full content fixture
  (published cover + draft cover), builds once and records the
  emitted set, then removes the draft's `cover:` line, rebuilds, and
  asserts the emitted set is identical. It then copies a draft-only
  fixture, rebuilds, and asserts that **zero** raster images and
  **zero** PDFs are emitted.
- The project filter renders with progressive enhancement: all cards
  are present in the initial HTML, the form starts with the `hidden`
  attribute (and therefore invisible without JavaScript), and the
  inline script unhides it. Search and category filters combine with
  AND logic, a live result count updates, and the reset button
  restores the full set. The `Playwright` test that disables
  JavaScript asserts that all cards stay visible and the filter form
  remains hidden.
- The contribution calendar (enabled via `SITE_GITHUB_ENABLED=true`
  with a sanitized `github-snapshot.json` fixture) renders the
  expected week columns, a 60-day fixture, level colours 0–4, month
  labels, a `range`, a `total`, a date inspector (Playwright
  `fill` triggers the change event and the output reads back
  `"{count} contributions"`), and a `<details>` daily data table
  alternative. A snapshot-free run with the same env shows the
  absence note.
- Repository metrics for a project whose `repository: "owner/name"`
  matches a sanitized snapshot entry (`abhayhk2001/beta-tooling`,
  7 stars, 2 forks, TypeScript) are joined onto the card; projects
  without a matching snapshot are rendered without metrics (no
  zeroed values).
- Subpath deployment (`ASTRO_BASE=/portfolio/`) produces
  `/portfolio/_astro/…` CSS, `/portfolio/projects/` nav links, a
  `/portfolio/` 404 link, and a `https://abhayhk2001.github.io/portfolio/`
  canonical. Root build with no `ASTRO_BASE` produces
  `href="/projects/"` and `https://abhayhk2001.github.io/`.
- Content validation (`npm run content:validate` and the build's
  validation step) accepts all five valid fixtures, rejects the
  `bad-url`, `bad-date`, `bad-task-status`, `dup-featured-order`, and
  `dangling-ref` invalid fixtures, and the full Astro build in
  content mode fails on `bad-date` (schema error surfaces in
  `result.stdout`).
- `npm run project:new -- demo-project` creates a valid draft file
  with today's ISO date, refuses to overwrite an existing file (exit
  code 1, "already exists" message), and refuses an invalid slug
  (exit code 1, "Invalid slug" message).

## CI / Deployment configuration

- `.github/workflows/ci.yml`: runs on every push and pull request;
  `setup-node@v4` with Node 24, `npm ci`, `npm run check`, `npm test`,
  `npm run test:integration`, `npm run build`. No secrets. The
  production build runs without `GITHUB_TOKEN` and never performs
  network access.
- `.github/workflows/deploy.yml`: gated to `workflow_dispatch` only;
  the `push:` block is commented out and includes a comment pointing
  the maintainer to `docs/deployment.md`. When enabled, the workflow
  uses the first-class `actions/configure-pages`,
  `actions/upload-pages-artifact`, and `actions/deploy-pages`
  integrations to publish `./dist` to the `github-pages` environment.
- `npm run build` is deterministic across base / mode changes: the
  build script chains `astro sync --force` and clears the previous
  base URL. The integration test harness additionally clears
  `node_modules/.astro/` and `node_modules/.vite/` per scenario.

## Manual checks performed

- Built with authored fixtures present: zero fixture strings appear in
  the skeleton `dist/`, no fixture image or PDF is emitted, `robots.txt`
  disallows all crawlers.
- Built with `SITE_GITHUB_ENABLED=true` and a snapshot installed in
  skeleton mode: the calendar does NOT render — it stays as the
  decorative `calendar-placeholder` block. Skeleton mode prevents
  network activity regardless of the adapter flag.
- Built content mode with no snapshot: the project card's
  `abhayhk2001/beta-tooling` does not appear anywhere in the HTML;
  the calendar shows the "no valid GitHub snapshot is available"
  absence note.
- Built subpath and root: link prefixes flip; canonical URL updates;
  the 404 page links to the absolute base root.
- Disabled JavaScript in Playwright: projects page still shows all
  three cards, filter form remains hidden, count and reset controls
  are absent.
- Resized the viewport in Playwright to 360, 390, 768, 1024, and
  1440 px: `document.documentElement.scrollWidth - clientWidth` is
  `≤ 0` at every width; the calendar's local scroll container is
  present and visible.
- Keyboard focus from `body` on the overview reaches the `.skip-link`
  as the first focusable element; the link targets `#main-content`.
- `prefers-reduced-motion`: a global media query disables
  `animation-duration` and `transition-duration`; no animated UI ships
  in either mode.

## Manual checks that were not run

- **Deployment to a real GitHub Pages destination.** The destination
  repository (`abhayhk2001.github.io` or a project repository) is
  intentionally unconfirmed. Enabling the deploy workflow requires
  the maintainer to set `deployment.base` and (optionally) the
  GitHub Pages environment in repository settings; see
  `docs/deployment.md`. I did not push to a remote, did not run
  `gh repo create`, and did not execute the `deploy.yml` workflow.
- **Lighthouse / production performance audit.** The build budget
  (30 KB JS / 30 KB CSS / 500 KB first load) is comfortably met by the
  skeleton (no JS, single 15 KB CSS, each HTML page under 11 KB) and
  comfortably met by the content fixture (the e2e Playwright build
  produced 2 webp variants and a 0.3 KB difference in `dist/_astro/`
  vs the skeleton). A real Lighthouse run requires a deployed URL and
  was not in scope.
- **Visual review by a designer.** Layout sizes (sidebar 296 px,
  content max 1280 px, 32 px gutters, 6 px radius, 1 px borders) are
  initial values from the plan, set to be adjusted after visual
  inspection. No designer review was performed.
- **Multi-language or localization support.** Not in scope; the
  plan defers it.
- **Real `npm run github:sync` against `api.github.com`.** The
  sync script is unit-tested with fixture payloads and tested for
  failure paths. A live network call was not made in this
  environment.
