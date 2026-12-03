# Content authoring guide

This guide explains how to add and edit portfolio content using the file-based
authoring pipeline. It assumes you have read `README.md` and can run the
project locally (`npm install`, `npm run build`).

## How it works

The site is built from four **content collections** of files on disk. Each
collection has a **schema** (in `src/lib/content/schemas.ts`) that is
validated:

- at build time, by Astro (catches shape, URL, date, and enum errors), and
- at validation time, by `npm run content:validate`, which additionally
  enforces cross-record rules (featured ordering, dangling references,
  publish readiness, slug format, authored asset existence).

Authored content lives in `src/content/`. In **skeleton mode**, the build
sources `src/content-skeleton/` instead, so authored files stay entirely out of
the build graph: no validation in Astro, no processing, no image emission,
no data in the output. The `content:validate` step still scans the
authored files.

The collection layout is:

```
src/content/
  projects/     one Markdown file per project (YAML frontmatter, body reserved)
  research/     one YAML file per research record
  experience/   one YAML file per role or education entry
  profile/      single profile.yaml (with optional avatar / cv)
```

A blank template for each collection lives in `templates/`, **outside**
collection discovery.

## Adding content

The site uses `presentationMode: "content"` in `src/site.config.ts`.

1. Copy the relevant `templates/*.md` / `*.yaml` into the matching
   `src/content/` subdirectory and fill it in. Set `publication: published`
   on project, research, and experience records ready to appear on the site.
2. Edit `src/site.config.ts`:
   - Set `github.enabled: true` and fill in `github.repositories` with the
     GitHub repository names (`owner/name`) whose metadata you want to
     display, when you are ready for that step.
   - Set `deployment.base` to the path the site is served from (empty
     string for the user-site repository, or `"/<repo>/"` for a project
     repository). Update `deployment.origin` if needed.
3. Run `npm run build` locally to confirm the build succeeds and the site
   reads your records. Visit `http://localhost:4321/` with
   `npm run dev` (or use `npm run preview` after building).
4. Commit and push. Deployment is gated — see `docs/deployment.md`.

> **Warning about drafts in a public repository.** The `publication:
> "draft"` status is a *build-time* filter, not a privacy control. Source
> files for draft records live in your repository and are visible to anyone
> with read access. Do not put truly private information in a draft that you
> do not want public.

## Projects

One project per file. The filename (without `.md`) is the project slug. The
file body is reserved for a future README detail page; leave it empty for
now.

`npm run project:new -- my-project` creates `src/content/projects/my-project.md`
from the template, validates the slug, refuses to overwrite an existing
file, and stamps `updatedAt` with today's ISO date. The new record starts
in `publication: "draft"`.

### Frontmatter fields

| Field           | Required         | Type / Values                                                |
|-----------------|------------------|--------------------------------------------------------------|
| `title`         | yes              | string (1–80 chars)                                          |
| `summary`       | yes              | string (1–240 chars; ~25–45 words reads well)                |
| `category`      | yes              | one of `software`, `systems`, `research`, `data`              |
| `technologies`  | yes              | array of up to 3 strings, each ≤ 24 chars; publishing needs at least one |
| `publication`   | default `draft`  | `draft` (hidden), `published`, `archived`                   |
| `lifecycle`     | default `planned`| `planned`, `active`, `paused`, `completed`                  |
| `featured`      | default `false`  | boolean; show on the Overview "Pinned work" section         |
| `featuredOrder` | if featured      | integer 1–6, unique across all records (any publication)     |
| `sortOrder`     | default 1000     | integer; lower appears first in the full listing             |
| `updatedAt`     | yes              | ISO date (e.g. `2026-10-17`) — set automatically by `project:new` |
| `links`         | default `[]`     | array of up to 6 `{ kind, label, url }` items                 |
| `repository`    | optional         | `owner/name` of a GitHub repository (joined from a snapshot)  |
| `supportedOutcome` | optional      | one supported outcome with context (≤ 280 chars)             |
| `cover`         | optional         | path to an image relative to this file, e.g. `./cover.png`   |
| `coverAlt`      | required if cover| string describing the image for accessibility               |
| `tasks`         | default `[]`     | reserved for future task tracking; not rendered yet          |
| `detailReady`   | default `false`  | reserved for the future README detail route                  |

`links[].kind` is one of `code`, `paper`, `demo`, `site`, `docs`,
`github`, `linkedin`, `other`. The `url` can be an absolute URL, a
protocol-relative URL, or a site-relative path starting with `/`. For the title link, the
site uses the highest-priority link (code > paper > demo > site > docs >
github > linkedin > other); with no links the title renders as plain text
(no fabricated destination).

### Publishing, pinning, archiving, reordering

All of this is done by editing frontmatter — there is no admin UI.

| To…               | Edit                                                                       |
|-------------------|-----------------------------------------------------------------------------|
| Publish           | `publication: "draft"` → `published` (and ensure `technologies` has ≥ 1)    |
| Unpublish (draft) | `published` → `draft`                                                      |
| Archive           | `published` → `archived`                                                    |
| Pin to Overview   | add `featured: true` and a unique `featuredOrder: 1`…`6`                   |
| Unpin             | remove `featured` and `featuredOrder`                                       |
| Reorder pinned    | swap two records' `featuredOrder` values                                    |
| Reorder listing   | adjust `sortOrder` (lower = earlier)                                        |

Run `npm run build` after any change to update the site. No page,
component, or registry edits are required — the views read everything from
the collection.

### Authored assets

Project covers, the profile avatar, and the optional CV live next to
their records, **outside `public/`**. For example:

```
src/content/projects/my-project.md
src/content/projects/my-project/cover.png   (referenced as ./my-project/cover.png)
```

…or:

```
src/content/projects/my-project.md
src/content/projects/cover.png               (referenced as ./cover.png)
```

The build validates that the referenced file exists (`npm run
content:validate`) and emits the file **only when the record that
references it is published and rendered**. Drafts, archived records, and
skeleton mode never emit any authored asset.

The CV can be a nested file such as `./documents/resume.pdf` within the
profile directory. Content builds copy the selected PDF to `cv.pdf`
under the deployment base.

## Research

One record per file in `src/content/research/`. Frontmatter:

| Field         | Type / Notes                                                         |
|---------------|----------------------------------------------------------------------|
| `title`      | string (1–200)                                                       |
| `authors`    | array of 1+ strings                                                  |
| `year`       | integer 1900..2100                                                   |
| `venue`      | optional string (journal / conference)                               |
| `status`     | `published`, `accepted`, `submitted`, `preprint`, `in-progress`      |
| `doi`        | optional string                                                      |
| `paperUrl`   | optional URL                                                          |
| `codeUrl`    | optional URL                                                          |
| `projectSlug`| optional — must match an existing project file (any publication)      |
| `summary`    | optional short summary (1–2 sentences)                               |
| `publication`| default `draft` — `published` makes the record appear                  |

Draft and archived records are never rendered. Published `in-progress`
records are. The build fails when a `projectSlug`
references a project that does not exist.

## Experience

Use one record per file at `src/content/experience/<slug>.yaml`.
The slug uses lowercase letters, digits, and single hyphens. Keep files
directly in this directory.

| Field        | Notes                                                                  |
|--------------|------------------------------------------------------------------------|
| `kind`       | `role` or `education`                                                   |
| `organization` | string                                                                |
| `title`      | string                                                                |
| `location`   | optional                                                              |
| `startDate`  | ISO date                                                              |
| `endDate`    | optional ISO date (omit for ongoing roles)                            |
| `brief`      | optional summary for the Experience list (1–280 characters)            |
| `roles`      | optional role history, newest first, with a `title`, `startDate`, and optional `endDate` for each role |
| `summary`    | 1–6 concise bullet points                                              |
| `links`      | optional array of up to 4 `{ kind, label, url }`                      |
| `publication`| default `draft`                                                       |

Published roles and education appear newest first by start date. The
Experience list uses the first summary bullet when `brief` is omitted.
For records with a role history, the timeline shows the organization's full
tenure above its card and the dates of each role within it.
Each record gets a detail page at `/experience/<slug>/` with its full
summary and links. Date order is validated (`endDate` must not be before
`startDate`).

## Profile

`src/content/profile/profile.yaml` (single record). Frontmatter:

| Field           | Notes                                                                  |
|-----------------|------------------------------------------------------------------------|
| `name`          | shown in the sidebar, the document title, and the Overview "name / portfolio" |
| `username`      | shown in the header in content mode (e.g. `octocat / portfolio`)   |
| `headline`      | one line under the username                                            |
| `bio`           | 2–3 lines shown in the sidebar                                         |
| `location`      | optional, shown with a location icon in the sidebar                    |
| `email`         | optional, rendered as a `mailto:` link                                 |
| `cvFile`        | optional, path to a PDF relative to this file (e.g. `./cv.pdf`)        |
| `links`         | external actions (GitHub, LinkedIn, …) shown as sidebar buttons        |
| `affiliations`  | labeled lines, optionally linking to an institution                     |
| `readmeIntro`   | the Overview README panel introduction                                |
| `readmeInterests` | 1–3 short interest tags shown in the README panel                     |
| `avatar`        | optional, path to an image relative to this file                        |

`links[].kind` is the same enum as project links. Paths such as
`/projects/#project-example` in profile, project, and experience links
are resolved under the deployment base.

## GitHub snapshot (optional)

A sanitized snapshot of GitHub activity can be published by
`npm run github:sync`. The command reads the configured `GITHUB_TOKEN`
environment variable, fetches public metadata for `github.repositories`
and the public contribution calendar for `github.username`, validates both
with the strict allowlist in `src/lib/github/snapshot-schema.ts`, and
writes the result atomically to `src/data/github-snapshot.json`. The
build reads this file in content mode and renders the calendar plus
verified repository metrics on the project cards. Skeleton mode shows a
decorative placeholder. In content mode, the calendar shows an absence
note when the adapter is disabled or the snapshot is missing, invalid,
or belongs to a different configured username.

The GitHub adapter is **disabled by default**. The build never performs
network access regardless of `github.enabled`. Synchronization is an
explicit command and offline builds work without credentials.

## Common validation errors

`npm run content:validate` lists every error and exits with a non-zero
code so `npm run build` (which runs validate first) fails loudly:

- `summary: …` — empty or too long.
- `technologies: …` — published records must have at least one.
- `links.0.url: …` — not an absolute https URL and not a `/…` path.
- `updatedAt: …` — not a parseable date.
- `tasks.0.status: …` — not in `backlog`, `in-progress`, `done`.
- `featured: true requires a featuredOrder` / `featuredOrder is set but featured is false`.
- `featuredOrder N duplicates "<other slug>"`.
- `at most 6 published projects may be featured`.
- `research "…": projectSlug "…" does not match any project file`.
- `slug "…" is invalid` — only lowercase letters, digits and single
  hyphens.
- `cover references "./…" which does not exist` (or unsupported extension).
