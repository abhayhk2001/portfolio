# Verification

This document records results from a run on 2026-11-02, in skeleton mode,
on macOS with Node 24 and Astro 7.4.0, from a clean clone after `npm ci`.

The shipped state is **skeleton mode** (the default in
`src/site.config.ts`): no authored content, no GitHub snapshot, no
deployment credentials, no network access from the build.

## Summary

| Check                                        | Result           | Notes                                                                |
|----------------------------------------------|------------------|----------------------------------------------------------------------|
| `npm run check`                              | **0 errors**     | `astro check` + `tsc --noEmit -p tsconfig.scripts.json`              |
| `npm test` (unit, vitest)                    | **74 / 74 pass** | URL base, rules, views, snapshot schema, sanitizers, calendar, schemas, sync-core |
| `npm run test:integration` (vitest)          | **15 / 15 pass** | Fixture-driven Astro builds across all acceptance categories         |
| `npm run test:e2e` (Playwright, chromium)   | **16 / 16 pass** | Browser smoke tests against the content-mode fixture build           |
| `npm run build`                              | **succeeds**     | `content:validate` + `astro sync --force` + `astro build`              |
| Skeleton `dist/` size                        | **68 KB total**  | See detailed breakdown below                                       |
| Skeleton emitted raster images / PDFs        | **0 / 0**        | No authored assets in skeleton mode                                  |
| CI workflow                                  | configured, gated| `ci.yml` runs on push/PR; `deploy.yml` is `workflow_dispatch` only   |
| Deployment to a real GitHub Pages repo        | **not run**      | Destination repo intentionally unconfirmed; see `docs/deployment.md` |

## Skeleton mode output (default shipped state)

**No raster images, no PDFs, no authored assets** are emitted in
skeleton mode. The only emitted asset is a single CSS bundle, and each
HTML page is under 11 KB raw. (There is no
client JS in the default skeleton build: the projects filter is content
mode only.)

`dist/index.html` markers:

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
  matches a sanitized snapshot entry (`<owner>/beta-tooling`,
  7 stars, 2 forks, TypeScript) are joined onto the card; projects
  without a matching snapshot are rendered without metrics (no
  zeroed values).
- Subpath deployment (`ASTRO_BASE=/portfolio/`) produces
  `/portfolio/_astro/…` CSS, `/portfolio/projects/` nav links, a
  `/portfolio/` 404 link, and a `https://<owner>.github.io/portfolio/`
  canonical. Root build with no `ASTRO_BASE` produces
  `href="/projects/"` and `https://<owner>.github.io/`.
- Content validation (`npm run content:validate`) rejects the
  `bad-url`, `bad-date`, `bad-task-status`, `dup-featured-order`, and
  `dangling-ref` invalid fixtures, and the Astro build in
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
- `npm run build` chains `astro sync --force`, so a change of base or mode
  does not reuse stale generated types. The integration test harness additionally clears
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
  `<owner>/beta-tooling` does not appear anywhere in the HTML;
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
  repository (`<owner>.github.io` or a project repository) is
  intentionally unconfirmed. Enabling the deploy workflow requires
  the maintainer to set `deployment.base` and (optionally) the
  GitHub Pages environment in repository settings; see
  `docs/deployment.md`. The `deploy.yml` workflow has not been executed.
- **Lighthouse / production performance audit.** This requires a
  deployed URL.
- **Visual review by a designer.** Layout sizes (sidebar 296 px,
  content max 1280 px, 32 px gutters, 6 px radius, 1 px borders) are
  initial values, set to be adjusted after visual
  inspection. No designer review was performed.
- **Multi-language or localization support.** Not in scope.
- **Real `npm run github:sync` against `api.github.com`.** Only the
  sanitizers are unit-tested; the sync script's fetch and retry path has
  no test, and a live network call has not been made.

## Known failure

`npm run content:validate` rejects any profile with a `cvFile`, because the
asset check does not allow `.pdf`. This includes the valid `content`
fixture; the tests build that fixture with `astro build` directly, so they
do not catch it.
