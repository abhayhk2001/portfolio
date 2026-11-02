# GitHub Pages deployment

Deployment is configured but intentionally gated — see the note on
`workflow_dispatch` below. This guide explains how to enable the deploy
workflow and what to verify in the destination repository.

## Destination repository

The site is built for two possible destinations. Pick one:

| Destination                        | `deployment.base` in `src/site.config.ts` |
|-------------------------------------|---------------------------------------------|
| User-site repository `<owner>.github.io` | `""` (empty string) — root              |
| Project repository (any name)      | `"/<repository-name>/"` — repo subpath      |

`deployment.origin` should remain `https://<owner>.github.io` for
both cases. The `<link rel="canonical">` element on each page is built
from this origin plus `Astro.url.pathname`, so it stays correct after the
base is changed.

## Build behavior

- The build is fully offline. It never performs network requests and never
  reads credentials. The CI workflow does not require any secrets.
- The default build is the **skeleton**: decorative placeholders, no
  authored content or assets in the output, `noindex` meta + `robots.txt`
  disallow. Switch to content mode in `src/site.config.ts` to publish real
  content.
- An optional GitHub snapshot (`src/data/github-snapshot.json`) is
  produced only by the explicit `npm run github:sync` command. The build
  never fetches GitHub data.

## CI workflow

`.github/workflows/ci.yml` runs on every push and pull request to `main`:
type check, content validation, unit tests, fixture-driven integration
builds, and a production build. It does not need any secrets.

`.github/workflows/deploy.yml` is **gated** — it only runs when a
maintainer triggers it manually from the Actions tab (`workflow_dispatch`).
This is the safest default until the destination repository is confirmed.

### Enabling automatic deploys

1. Confirm the destination repository in this checkout (see the table
   above) and update `src/site.config.ts` to match.
2. Open `.github/workflows/deploy.yml` and uncomment the `push:` block
   under `on:`:

   ```yaml
   on:
     workflow_dispatch:
     push:
       branches: [main]
   ```

3. Commit and push.
4. In the GitHub repository, open **Settings → Pages** and set **Source**
   to **GitHub Actions**. The environment name (`github-pages`) in the
   workflow must match the environment you create (or be auto-created
   with the appropriate allowlist).
5. Trigger a deploy manually from the Actions tab to confirm the URL. Pushes
   to `main` deploy automatically from then on.

### Required GitHub repository settings

- **Settings → Pages → Source**: GitHub Actions.
- **Settings → Environments → github-pages**: any deployment protection
  rules (required reviewers) you want enforced.
- **Settings → Actions → General → Workflow permissions**: Read and write
  permissions, or use the explicit `permissions:` blocks in the workflow.

### Notes

- The deploy workflow uses the first-class GitHub Actions Pages
  deployment integration (`actions/configure-pages`,
  `actions/upload-pages-artifact`, `actions/deploy-pages`); it does not
  push to a `gh-pages` branch.
- The integration rebuilds a clean `dist/` every time and uploads it as
  a Pages artifact. There is no local "Pages" branch to manage.
- The build never touches `GITHUB_TOKEN`. If you later want a
  scheduled GitHub sync, add a read-only token as a secret. GitHub rejects
  secret names starting with `GITHUB_`, so choose another name, expose it to
  the job as `GITHUB_TOKEN`, and add a job that runs `npm run github:sync` followed by `npm run build`
  on a schedule; that workflow should not be the deploy workflow.

## Building locally to verify

```bash
npm install
npm run build              # default: skeleton into ./dist
SITE_PRESENTATION_MODE=content npm run build   # content mode (requires authored files)
npm run preview             # serves ./dist (Astro 7 daemonizes preview in the background)
```

Visit `http://localhost:4321/`.
