# Agent conventions

This file documents conventions for future agents and contributors. Read it
before making non-trivial changes.

## Build and test commands

- `npm run check` — `astro check` plus `tsc --noEmit -p tsconfig.scripts.json`.
  Run before every commit. Both must report zero errors.
- `npm test` — unit tests. Pure logic only, no network or filesystem
  beyond in-memory fixtures.
- `npm run test:integration` — fixture-driven integration tests that
  build the real site with temporary content. They clear Astro's
  `.astro/`, `node_modules/.astro/`, and `node_modules/.vite/` caches
  per scenario, so they can be run locally and in CI without hidden
  state. The test harness sanitizes the `BASE_URL`, `SSR`, `MODE`,
  `NODE_ENV`, and `VITEST*` environment variables that vitest injects
  into its workers (otherwise they leak into the child `astro build`
  processes and break the subpath base).
- `npm run test:e2e` — Playwright checks. Backed by a tiny foreground
  static server (`scripts/serve-dist.mjs`); Astro 7's `astro preview`
  runs as a background daemon, so it cannot act as a Playwright
  `webServer` process.
- `npm run build` — `npm run content:validate` + `astro sync --force`
  + `astro build`. `astro sync --force` is required so that a switch
  between presentationMode values, or a change in the `base` config,
  produces a deterministic output even when `.astro/` already exists.

## Test environment overrides (do not document these to visitors)

These environment variables are read by `src/site.config.ts` and the
content collection loaders. They exist for tests and CI, not for
end-user workflows.

| Variable                     | Effect                                                          |
|------------------------------|----------------------------------------------------------------|
| `SITE_PRESENTATION_MODE`     | Force `skeleton` or `content` regardless of the config file     |
| `SITE_GITHUB_ENABLED`        | Force the GitHub adapter flag on or off                        |
| `ASTRO_BASE`                 | Override the configured base path (e.g. `/<repo>/`)            |
| `ASTRO_OUT_DIR`              | Override the output directory (integration + e2e use this)      |

The canonical switch for visitors remains `presentationMode` in
`src/site.config.ts`.

## Architectural invariants

These choices are intentional; do not "simplify" past them.

- **Skeleton mode sources the content collections from
  `src/content-skeleton/`, not from `src/content/`.** That keeps
  authored files — and every asset they reference — completely out of
  the build graph (no validation, no processing, no emission). The
  `src/content/` directories exist in the repository only to host the
  `.gitkeep` markers; the real `src/content/profile/profile.yaml` is
  invalid in skeleton mode and would fail the `file()` loader. Do not
  move authored content into `src/content/` while the shipped state
  is skeleton.
- **The projects collection uses `publishedGlob` (a tiny custom loader
  in `src/lib/content/published-loader.ts`), not the built-in `glob`
  loader.** Drafts and archived records must never enter the content
  store, so the `image()` schema never sees their assets and they
  cannot be emitted. Keep the loader mirroring the shape of the
  built-in loader (id = relative path under base, filePath = relative
  path under project root) so cross-record rules continue to work.
- **The `astro:content` module is always in the build graph** (pages
  import the content bundle), which means Astro's
  `astro:asset-imports` virtual module eagerly imports every image in
  the content store. That's why `src/content.config.ts` deliberately
  uses `src/content-skeleton/…` directories in skeleton mode, and why
  the projects loader filters to `publication: "published"` — to keep
  authored assets out of the build graph entirely.
- **`import.meta.glob` only supports inline string literals in Astro
  7 / Vite 8.** A pattern stored in a `const` variable produces an
  empty map. This bit `src/lib/content/asset-map.ts` during
  implementation; the codebase dropped that module in favour of
  Astro's native `image()` schema. Do not reintroduce `import.meta.glob`
  with a `const` pattern.

## Editorial rules

- `publication: "draft"` records stay in the repository. Draft files
  are visible to anyone with read access. Do not treat drafts as a
  privacy mechanism.
- Published projects must have at least one technology label
  (enforced by `checkPublishReadiness` in `src/lib/content/rules.ts`
  and run by both `npm run content:validate` and the build).
- `featuredOrder` is unique across all projects regardless of
  publication. A draft with `featuredOrder: 1` blocks a published
  record from using `featuredOrder: 1`.
- `repository: "owner/name"` on a project is joined against a
  sanitized GitHub snapshot. Without a snapshot, the project is
  rendered without repository metrics — that is intentional, not a
  bug.

## File layout

```
AGENTS.md                    this file
README.md                    project overview
docs/                        long-form documentation
  content-authoring.md
  deployment.md
  verification.md
public/                      static, no authoring content ever
  favicon.svg
  .nojekyll
src/
  content.config.ts          collection definitions (skeleton/content + publishedGlob)
  site.config.ts             presentationMode, github, deployment
  styles/global.css          design tokens + component styles
  layouts/ProfileLayout.astro
  pages/                     /, /projects/, /research/, /experience/, 404, robots.txt, sitemap.xml
  components/                Header, ViewNav, Sidebar, ProjectCard, ProjectsFilter,
                             ContributionCalendar, etc.
  lib/
    url.ts
    content/
      schemas.ts              zod schemas (publication vs lifecycle)
      rules.ts                cross-record rules (pure)
      views.ts                public view-model projection (pure)
      load.ts                 build-time content bundle (astro:content only)
      asset-map.ts            (intentionally empty — removed)
      published-loader.ts     custom loader: only published projects reach the store
      cv-files.ts             on-demand resolution of profile CV
    github/
      snapshot-schema.ts
      sanitize.ts
      calendar.ts
      repo-join.ts
      snapshot-store.ts
content-skeleton/            empty placeholder directories for skeleton mode
templates/                   blank authoring templates (outside collection discovery)
scripts/                     content:validate, project:new, github:sync, e2e-build, serve-dist
tests/                       unit, integration, e2e
public/                      static, never receives authored content
```

## Commits

Short, imperative summary, one concern per commit. The history of
the initial implementation follows the step plan in
`portfolio_profile_agent_plan.md` and `portfolio_coding_agent_prompt.md`,
so a reviewer can see the architecture emerge.
