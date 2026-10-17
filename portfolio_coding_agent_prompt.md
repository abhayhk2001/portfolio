# Coding-agent prompt: skeleton portfolio and file-based content system

Read the accompanying portfolio_profile_agent_plan.md (version 2.0) as the detailed requirements. It supersedes earlier instructions to populate the site with real profile/project/GitHub data.

Build the portfolio backbone now. Do not stop to ask for a CV, avatar, final project list, credentials, or a destination repository. If no existing repository is provided, work in a new isolated local directory. Read applicable AGENTS.md and preserve unrelated changes.

Use Astro static output, strict TypeScript, custom CSS tokens, system fonts and selected inline SVG icons. Target GitHub Pages, supporting both root and repository-subpath deployments. Build separate Overview, Projects, Research and Experience routes sharing a GitHub-inspired dark profile shell, plus a useful 404. Prioritize the Overview composition.

The default build must be skeleton-only. Keep real navigation, headings and a short “Content will be added” explanation. All data-bearing areas—avatar, name, bio, actions, affiliations, README text, project cards, research, experience and calendar—must be static placeholder shapes. No fake metrics, green contribution activity, lorem ipsum, sample project claims, real user data, or live fetching. Placeholders are non-interactive and decorative to assistive technology; do not simulate endless loading. Default settings: presentationMode: skeleton and github.enabled: false. Store abhayhk2001 only as future GitHub configuration.

Implement a real file-based authoring pipeline behind that scaffold:
- One project Markdown file with YAML frontmatter per project; its body is reserved for a future README.
- Validated schemas for projects, profile, research and experience, blank templates outside collection discovery, and automatic file discovery.
- Separate editorial publication (draft/published/archived) from work lifecycle (planned/active/paused/completed).
- Deterministic listing and featured ordering, relationship and asset validation, and a public view-model projection.
- npm run project:new -- <slug>, content:validate, check, test, build, preview and optional github:sync commands.
- A complete docs/content-authoring.md covering create/edit/publish/pin/archive/rebuild.
- A documented one-time switch to content mode. Afterward, adding or editing published files and rebuilding updates every applicable view without page/component/registry edits.
- Basic content-mode rendering and project filtering, proven using temporary synthetic fixtures; ship empty production collections.
- Preserve optional future task data with backlog/in-progress/done validation, but implement no README detail route or Kanban UI.

Do not leak draft/hidden records via HTML, scripts, metadata, indexes or copied assets. Keep authored assets outside public/ and emit only assets used by published content in content mode. Skeleton mode must exclude all authored assets and remain noindex. Explain that draft source files in a public Git repository are not private.

Prepare an optional, disabled build-time GitHub adapter with sanitized snapshots and fixture tests. Skeleton mode must prevent network activity regardless of the enabled flag. Normal builds must work offline without credentials; synchronization is an explicit command. No visitor-side authenticated API requests, automatic repository import, scheduled job, or database.

Follow the requirements' schemas and acceptance matrix. Verify empty/no-token builds, scaffold with populated fixtures still showing no data, safe project creation, schema/date/URL/reference errors, publish/edit/feature/archive behavior, asset exclusion, GitHub failure handling, root/subpath links, no-JavaScript use and responsive accessibility. Use available browser tools; report unavailable checks accurately.

Leave the final configuration and output in skeleton mode, empty production collections and GitHub disabled. Prepare Pages configuration/workflow behind an explicit deployment gate; do not create/overwrite a remote repository or deploy. Deliver working source, lockfile, templates, author guide, local preview instructions, actual verification results and any remaining deployment inputs. Complete the implementation rather than returning another plan.
