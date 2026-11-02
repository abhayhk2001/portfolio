# Portfolio

A GitHub-inspired dark profile portfolio built with [Astro](https://astro.build/),
strict TypeScript, custom CSS tokens, and a file-based authoring pipeline.

The default shipped state is a **skeleton preview**: real navigation and
headings, decorative placeholders everywhere else, noindex + `robots`
disallow, and zero authored content or assets in the output. The site
switches to real, validated content by editing files and a single config
flag — no page, component, or registry edits are required.

The author guide is in [`docs/content-authoring.md`](docs/content-authoring.md).
The deployment guide is in [`docs/deployment.md`](docs/deployment.md).

## Quick start

Requires Node 22.22 or later.

```bash
npm install
npm run build           # skeleton preview into dist/
npm run preview         # serve dist/ (Astro 7 daemonizes preview in the background)
npm run dev             # local dev server
```

The default `presentationMode: "skeleton"` (in `src/site.config.ts`) means
the dev server also renders the skeleton. To preview content locally,
export `SITE_PRESENTATION_MODE=content` after copying templates from
`templates/` into `src/content/` and filling them in.

## Commands

| Command                          | What it does                                                                 |
|----------------------------------|--------------------------------------------------------------------------------|
| `npm run dev`                    | Astro dev server (skeleton unless env override)                                |
| `npm run build`                  | Validate authored content, then `astro sync --force` and `astro build`         |
| `npm run preview`                | Serve the built `./dist`                                                       |
| `npm run check`                   | `astro check` (Astro + TS) and `tsc` for the scripts package                    |
| `npm test`                       | Unit tests (Vitest)                                                            |
| `npm run test:integration`        | Fixture-driven builds against the real Astro build. **Deletes `src/content` and the GitHub snapshot without restoring them**; `git restore src/content` brings back the tracked files only |
| `npm run test:e2e`               | Playwright browser checks (temporarily swaps in a content fixture; run `npx playwright install chromium` first) |
| `npm run content:validate`        | File-based validation of every authored Markdown and YAML file                 |
| `npm run project:new -- <slug>`  | Create a new project Markdown file from the template                           |
| `npm run github:sync`             | Fetch a sanitized GitHub snapshot to `src/data/github-snapshot.json`           |

## Architecture at a glance

- **One Astro app**, static output, custom CSS tokens, system fonts,
  inline SVG Octicons (MIT).
- **Four content collections** — projects (Markdown with reserved body),
  research, experience, profile — with strict zod schemas and a single
  public view-model projection.
- **Editorial state** (`draft` / `published` / `archived`) is kept
  distinct from **work lifecycle** (`planned` / `active` / `paused` /
  `completed`). Drafts and archived records never enter the content
  store, so they are never rendered, indexed, or have their assets
  emitted.
- **Project images and the profile avatar and CV** live next to the
  authored content (outside `public/`) and are validated + emitted
  on demand only for records that are actually rendered.
- **The optional GitHub adapter** is disabled by default. The build
  never performs network access regardless of `github.enabled`. Running
  `npm run github:sync` is an explicit command that produces a
  sanitized, allowlisted snapshot for the contribution calendar and
  repository metrics on the project cards.
- **CI** (`.github/workflows/ci.yml`) runs the type check, unit tests,
  fixture integration tests, and a production build (which validates
  content) on pushes to `main` and on pull requests. **Deploy**
  (`.github/workflows/deploy.yml`) is gated to `workflow_dispatch` until
  the destination repository and base path are confirmed.

## Switch to content mode

See [`docs/content-authoring.md`](docs/content-authoring.md) for the
full guide, and [`docs/deployment.md`](docs/deployment.md) for GitHub
Pages setup. The short version:

1. Copy a template from `templates/` into the matching `src/content/`
   subdirectory and fill it in. `npm run project:new -- my-project`
   scaffolds a project record.
2. Set `presentationMode: "content"` in `src/site.config.ts`.
3. Run `npm run build` to confirm everything validates.
4. Update `deployment.base` and `deployment.origin` for the destination
   repository.
5. Enable the deploy workflow (see `docs/deployment.md`).

## Verification

`docs/verification.md` records results from the skeleton and content modes
and the test suites, plus the manual checks that have and have not been run.

## Limitations

- A profile with a `cvFile` fails `npm run content:validate`, and so `npm run build`, because the asset check does not allow `.pdf`.
- GitHub Pages deployment and a live `npm run github:sync` have not been run.

## Security note

The `publication: "draft"` status is a *build-time* filter, not a privacy
control. Draft files live in the repository and are visible to anyone
with read access. Do not put truly private information in a draft that
you do not want public.

## License

MIT; see [LICENSE](LICENSE). Octicons (used as inline SVG): MIT, © GitHub, Inc.
