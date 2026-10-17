# GitHub-inspired portfolio: profile specification and agent plan

Status: architecture agreed; design defaults proposed; final content and destination repository pending.
Planning date: 2026-10-14.
Owner: Abhay Harish Kashyap. GitHub: abhayhk2001.
This document revises the supplied portfolio_requirements.md and defines the first implementation phase. It is a separate working plan, not website source code.

## 1. Agreed decisions and scope

| Decision | Agreed direction |
| --- | --- |
| Audience | Research faculty and engineering recruiters |
| Visual reference | Adapted GitHub user profile in dark mode |
| Stack | Astro with static output; Next.js is unnecessary |
| Hosting | GitHub Pages |
| Navigation | Separate views sharing the same profile shell |
| Main emphasis | Profile shell and Overview first |
| GitHub identity | abhayhk2001 |
| Future project experience | README-style project pages and Kanban progress boards |

Implement a coherent profile experience. Overview is the primary design and content milestone. Simple Projects, Research, and Experience views make the selected navigation functional; they are profile-level listings, not the later project-detail experience.

Deferred: project detail routes, rendered project READMEs, Kanban UI, issue editing, login, visitor accounts, database, CMS, contact-form backend, blog, heavy animation, global command palette, and theme switching. Do not interpret “other stuff” as authorization to invent features. No website has been built or deployed as part of this planning work.

## 2. Changes to the original brief

| Original | Revised requirement |
| --- | --- |
| Stack can be vanilla or Next.js | Astro, TypeScript, static HTML output |
| Strict single-page site | Shared profile layout with four static routes |
| Only Overview functional | All visible navigation works; companion views remain narrow |
| Fake search and PR/notification icons | Personal header with real GitHub/contact/CV actions |
| Follow button downloads resume | Clearly labeled CV link |
| Random contribution activity | Authenticated build-time GitHub snapshot; no fabricated values |
| All projects Public with stars | Repository badges/metrics only for verified public repositories |
| Example projects and affiliations | Real content from approved sources; examples are not accepted facts |
| Generic experience commit history | Real dates, roles, and concise outcomes in a timeline |
| Hundreds of calendar cells forbidden | Simple cells are acceptable; use a measured budget |
| Hover tooltips only | Pointer, keyboard, touch, and text alternatives |
| Tailwind mandatory | Custom CSS tokens by default; compiled Tailwind only if existing conventions justify it |

Retain the original system-font approach, subdued borders, blue links, green calendar, and two-column desktop composition. Use a personal monogram or simple code icon for the portfolio header, with a real GitHub link. Institutional/employer labels must reflect confirmed affiliation.

## 3. Routes and view behavior

Paths below are logical paths relative to the deployment base.

| Route | Visible label | Contents |
| --- | --- | --- |
| / | Overview | Profile README, selected work, research preview, real calendar, short experience preview |
| /projects/ | Projects | All approved portfolio project records; searchable/filterable listing |
| /research/ | Research | Approved publications and research projects with precise status and links |
| /experience/ | Experience | Roles and education with dates, responsibilities, and supported outcomes |
| 404.html | Not found | Same visual system, useful return link |

Use a shared ProfileLayout with header, sidebar, view navigation, main content, and footer. Navigation visually changes the main view while retaining a consistent shell. Start with ordinary links and prerendered pages; do not implement a hidden-panel SPA. Direct loads, reloads, back/forward navigation, copied URLs, and no-JavaScript visits must work.

Apply aria-current="page" to the selected link. These are navigation links, not ARIA tab widgets. Preserve visible underline and weight changes, including a warm GitHub-like selected underline such as #f78166. Count badges, if used, come from published portfolio records: “Projects” does not represent the user's total GitHub repository count.

Astro client-side transitions can be evaluated later if uninterrupted shell transitions are requested. They are not necessary for separate views.

## 4. Profile shell and Overview composition

### Header

Compact approximately 64px desktop header with a personal icon/monogram, “abhayhk2001 / portfolio” identity, and real actions. Do not add decorative notifications, issue buttons, fake search, or account menus.

GitHub is always available. Contact and CV links appear when their actual destinations are supplied. Keep mobile navigation visible as a horizontal scrollable strip rather than adding a hamburger for four links. If the header becomes sticky, the view navigation needs a defined offset and focus/anchor targets must not be covered.

### Sidebar

Desktop width: approximately 296px. Order:
1. Circular avatar, approximately 240–280px within the column.
2. Full name, username, current UIUC program.
3. Two or three concise lines of bio.
4. CV action and contact links.
5. Location and approved education/work information.
6. Optional labeled affiliation links.

Use the GitHub avatar as a provisional profile asset unless a preferred headshot is supplied. Store an optimized local asset after fetching; reserve dimensions. If unavailable, use a neutral initials fallback. Do not generate an image of the user.

Draft role: “Master of Computer Science student at UIUC.”
Draft positioning, subject to content review: “I work on machine learning and efficient software systems, with experience in firmware and data processing.”
Avoid an exhaustive tools list in the sidebar. Do not label employer logos “GitHub Organizations” unless actual public organization membership is verified. Qualcomm, Intel, UIUC, and RVCE are candidate background labels from user context, not a complete approved affiliation list.

Keep the sidebar in normal document flow for the initial build. A tall fixed/sticky sidebar can make content inaccessible on short screens and is not required for the GitHub appearance.

### Overview main column

1. **Profile README panel.** A small file-style header “abhayhk2001 / README.md”; a short introduction; two or three interests; links to Research and Projects. Target approximately 80–140 words. Use real text rather than badge images, animated banners, or third-party statistics images.
2. **Pinned work.** Four to six curated cards, in explicit editorial order. Show fewer if only fewer records are ready. Link to the Projects view to see all approved work.
3. **Research preview.** One or two supported research entries, with title, year, status, and paper/code links. Omit if content is not ready.
4. **GitHub contributions.** Actual dated contribution calendar and snapshot timestamp.
5. **Experience preview.** Up to three verified milestones or compact role summaries linking to Experience.

README and pinned work should appear early on desktop. Avoid moving the calendar above the portfolio's substantive work. On mobile, identity and actions should be compact enough that selected work does not sit beneath a long sidebar.

## 5. Project cards and Projects view

Each project record has a human-readable title, stable slug, category, concise summary, technologies, optional lifecycle status, evidence links, and explicit display order.

Card content:
- Repository-style icon and blue title.
- Category such as Research, Systems, or Software.
- A problem/contribution summary; approximately 25–45 words.
- One supported outcome when available, with context for any number.
- Up to three relevant technology labels.
- Optional user-maintained status.
- Repository language, stars, and forks only when real metadata is available.
- Explicit Code, Paper, or Demo links as applicable.

Do not nest links inside a clickable card-wide anchor. Do not truncate material results or hide essential text behind hover. A project's title can link to its best available real artifact during phase one. The future internal README route is used only after that route exists.

Proprietary work can be described in approved portfolio records, without a fake GitHub repo URL or fabricated Public badge. Missing repository metrics are omitted, not converted to zero. A real returned zero is valid.

In Projects, render all approved project cards before JavaScript runs. Progressive enhancement adds a labeled search field, category filter, results count, no-results message, and Reset button. Search title, summary, and technologies, case-insensitively; combine category and search with AND. Keep curated order. No network request or search library is needed for a small listing. Without JavaScript, all records remain accessible and nonfunctional enhancement controls are hidden.

## 6. Real GitHub integration

### Ownership of fields

| Content | Source |
| --- | --- |
| Selected projects, their order, summaries, personal contributions | User-maintained portfolio content |
| Project lifecycle status | Explicit user record; never infer from last commit |
| Public repository URL, language, stars, forks, archived flag | GitHub REST metadata |
| Calendar dates/counts/levels and total | GitHub GraphQL contributionCalendar |
| Profile image | GitHub avatar or user-supplied asset |
| Publications, job dates, evaluation metrics | Approved CV, paper, or user information |
| Kanban tasks later | Approved local content initially; GitHub Projects is a separate later decision |

A current GitHub metadata fetch on 2026-10-14 verified the following public, non-fork repositories. They are candidates, not an approved pinned selection.

| Repository | GitHub primary language | Planning implication |
| --- | --- | --- |
| NSCLC-Gene-Classification | Jupyter Notebook | Research candidate; associated publication identified below |
| invoice-data-extraction | C | Do not replace GitHub's field with an assumed language; separately explain confirmed CV/OCR methods |
| test-simdjson | Python | Systems candidate; confirm what the repository demonstrates |
| spark-on-kubernetes | Python | Data/systems candidate; inspect documentation before claiming an architecture |
| openssl-tests | Shell | QAT/OpenSSL candidate; verify contributions and benchmark conditions |
| DIET-Website | JavaScript | Web/software candidate; confirm role and outcomes |

Repository names and language proportions do not independently establish personal impact. Do not copy old search-index profile totals into the site. Do not publish raw connector results: they may include permissions and private repositories. Use a narrow public-data allowlist.

The paper “Novel Biomarker Prediction for Lung Cancer Using Random Forest Classifiers” identifies Abhay H Kashyap as a coauthor and links NSCLC-Gene-Classification. Source: https://pmc.ncbi.nlm.nih.gov/articles/PMC10126698/ . This supports a publication entry, not a claim of sole authorship or a personal role in every method.

### Fetching and snapshots

Use a Node build utility, not a visitor-side authenticated request. Fetch public metadata for the configured selected repositories and query public GitHub activity for abhayhk2001. Begin with the workflow's permitted token if it supports the actual queries; verify authorization. If a separate read credential is needed, use an Actions secret with only the necessary access. Never place credentials in PUBLIC_ variables, generated HTML, public JSON, logs, or the repository.

Persist a sanitized snapshot with schemaVersion, fetchedAt, per-section fetched timestamps, calendar period, selected repository metadata, and daily contribution records. Any archive/cache contains only approved public fields. Keep last-known-good snapshots as build inputs; their source can be a tracked sanitized file updated deliberately or an Actions cache. Choose one documented strategy during implementation.

Defaults: refresh on build or manual workflow execution. Proposed maintenance enhancement: a daily scheduled rebuild after deployment, with a documented manual refresh. Do not create an unrelated ChatGPT automation.

Fetch contract:
- Use bounded timeouts; retry at most once for transient network/5xx failures.
- Do not loop-retry authentication, validation, or rate-limit errors.
- Inspect GraphQL errors even when HTTP is 200.
- Validate login, public visibility, dates, nonnegative counts, expected shapes, and requested period.
- Treat null language as unavailable.
- Update a section only after validation; write atomically.
- A failure uses validated old data with its original refresh date, or omits the optional section if no snapshot exists.
- Never replace failed fetches with empty/zero data that looks successful.
- Invalid manually maintained content remains a build failure; optional network failure can degrade gracefully.

### Calendar presentation

Use actual calendar weeks returned by the API; handle leading/trailing partial weeks and leap dates. Do not hard-code 365 randomly colored cells. Render the graph at build time as a simple CSS grid: week columns with seven day slots. Month labels, weekday context, legend, date range, and a readable total accompany it. Use GitHub contribution levels mapped to the supplied green tokens.

Use exact period wording (“GitHub contributions, [start]–[end]”) when an old snapshot no longer describes the last year. Explain public activity scope concisely; do not suggest the graph covers proprietary work.

Hover detail is optional enhancement. Provide keyboard/touch inspection through a native date selector with adjacent date/count text, or an equivalently usable compact control. Avoid hundreds of tab stops. Include an expandable semantic daily-data table as a no-JavaScript/text alternative. If a richer tooltip is added, support focus/touch and dismissal; native title alone is insufficient. Horizontal scrolling stays inside the graph region, not the whole page.

## 7. Visual system and responsive rules

Default custom CSS with tokens, not a UI framework. Use inline SVG icons, ideally a small selected Octicons subset with appropriate license attribution. Do not load a whole icon font or component library.

| Token | Value |
| --- | --- |
| Body background | #0d1117 |
| Raised panel | #161b22 |
| Border | #30363d |
| Primary text | #c9d1d9 |
| Strong text | #e6edf3 |
| Link | #58a6ff |
| Selected navigation underline | #f78166 |
| Contribution levels | #161b22, #0e4429, #006d32, #26a641, #39d353 |

Maximum content width approximately 1280px. Desktop outer padding 32px; sidebar/main gap 32px. Main column uses minmax(0, 1fr) to prevent overflow. Standard card radius approximately 6px, border 1px, padding 16px. Small labels remain legible; default body text approximately 14–16px with comfortable line height. Treat these as initial layout values, adjust after visual inspection.

| Viewport | Behavior |
| --- | --- |
| 1024px and wider | Sidebar plus main column; pinned cards in two columns |
| 768–1023px | Compact profile block above main; two card columns only if readable |
| Below 768px | Compact avatar/name row, wrapped actions, single-column cards |
| All sizes | View navigation can scroll locally; calendar can scroll locally |

Test 360, 390, 768, 1024, and 1440px widths, plus short desktop height and 200% zoom. Name, descriptions, and URLs wrap. No page-wide horizontal overflow. Do not introduce custom scrollbars that impair controls.

Verify contrast rather than assuming every token is accessible in every context: normal text 4.5:1, large text 3:1, relevant UI boundaries/focus indications 3:1. Use text labels with category colors. Include skip link, landmarks, sensible heading hierarchy, visible focus, accessible icon names, and reduced-motion support. Profile name can be the shared h1; route titles use h2 and page metadata distinguish routes.

## 8. Content and source architecture

Suggested structure; adapt to the installed stable Astro version and existing repository conventions.

| Area | Responsibility |
| --- | --- |
| src/layouts/ProfileLayout.astro | Shared profile shell |
| src/components/ | Header, sidebar, nav, README, cards, calendar, timeline |
| src/pages/index.astro | Overview |
| src/pages/projects/index.astro | Project listing |
| src/pages/research/index.astro | Research listing |
| src/pages/experience/index.astro | Experience |
| src/pages/404.astro | Not found |
| src/content.config.ts | Validated content collections |
| src/content/projects/ | Markdown with project frontmatter |
| src/content/research/ | Publication/research records |
| src/data/profile.* and experience.* | Curated profile and dated entries |
| src/data/github-snapshot.json | Sanitized snapshot, if using tracked fallback |
| src/styles/ | Tokens and focused component styles |
| scripts/sync-github.mjs | Build-time fetch/validation |
| public/ | CV and appropriate static assets |
| .github/workflows/ | Build/verification and Pages deployment configuration |

Project schema: slug, title, summary, category, technologies, featuredOrder?, lifecycleStatus?, repositoryFullName?, evidenceLinks[], supportedOutcome?, draft, detailReady. A metric includes value/text, dataset or workload context, comparison/baseline when applicable, and source reference. Keep source/provenance notes out of visitor-facing copy unless relevant.

Research schema: title, authors, year, venue?, status (published/accepted/submitted/preprint/in-progress), DOI?, paperUrl?, projectSlug?, draft. Do not equate submitted with published.

Reject duplicate slugs, invalid links/statuses, duplicate featured order, and dangling project references. Omit draft records. A missing CV/contact is absent during development and explicitly listed as a launch gap; do not invent a destination.

Future project Markdown can supply READMEs. Reserve the detailReady flag but do not generate empty project routes now. Kanban is deferred: likely read-only public Backlog, In progress, Done columns with individually maintained tasks and timestamps. Project lifecycle and task completion are distinct. Do not infer a “percent complete” from task counts or implement writable visitor boards without a separate decision.

## 9. GitHub Pages configuration and deployment boundary

Use Astro static output. Configure site/base from the actual chosen repository:
- User-site repository abhayhk2001.github.io: origin https://abhayhk2001.github.io, root base.
- Project repository: same origin, base matching the chosen repository path.
Do not assume either repository exists or overwrite an existing site. Confirm destination and inspect it before editing.

Prefer trailing-slash directory routes, verify base-aware asset/navigation/CV URLs, and generate route-specific titles, descriptions, canonical URLs, sitemap, robots.txt, and a local social-preview image. Never publish localhost canonical URLs. Include a proper 404.

Use the current official Astro Pages workflow guidance; select supported stable versions and commit the lockfile. Keep Node/package-manager versions consistent locally and in Actions. Pull requests run checks/build without publishing; deployment uses the chosen production branch/manual trigger and the Pages environment. Fetch secrets are not exposed to untrusted pull requests. A scheduled rebuild, if enabled, must not commit unrelated changes.

This plan authorizes preparation of code/configuration when handed to a build agent. It does not itself identify a destination repository or authorize overwriting one. Work can proceed locally until those details are supplied; report concrete launch gaps. Do not substitute Sites hosting for the selected GitHub Pages target.

## 10. Performance targets

These are proposed acceptance budgets, not measured results:
- Core profile content and links delivered in initial HTML.
- No React runtime or client router in phase one.
- First-load JS at most 30 KB gzip; CSS at most 30 KB gzip.
- Initial Overview transfer at most 500 KB, excluding an on-demand CV download.
- System fonts; no externally hosted font request.
- Sized, optimized avatar; lazy-load only genuinely below-fold images.
- No visitor-time GitHub request required to display content.

Record a production-preview Lighthouse mobile audit under documented conditions, target Performance at least 95, and investigate observed regressions. Treat the score as a lab indicator, not proof of all devices. Check LCP target 2.5s and CLS target 0.1 in available measurements. Field INP cannot be claimed from an undeployed lab run. Adjust a budget only with a specific asset/behavior justification.

## 11. Agent execution sequence and completion gates

### Step 1: Inspect and establish inputs
Read applicable AGENTS.md, inspect repository state, dependencies, and existing CI. Preserve unrelated edits. If no repository is provided, prepare a new isolated local directory. Produce a short content inventory distinguishing confirmed facts, draft wording, candidate projects, and missing assets. Establish base-path configuration.

Gate: no example claims treated as facts; source/destination assumptions documented.

### Step 2: Establish Astro and content contracts
Install a compatible stable toolchain once; use TypeScript, content validation, custom CSS tokens. Define shared components, schemas, curated fixtures, and optional GitHub snapshot. Core build works offline using curated content/fallback.

Gate: unique routes/slugs, valid schemas, initial HTML includes substantive content.

### Step 3: Build and inspect Overview
Implement profile shell, README, selected cards, optional research preview, calendar slot, and experience preview. Inspect desktop/mobile composition before polishing additional views. Follow visual constraints; do not add generic marketing hero sections.

Gate: readable hierarchy, intentional whitespace, no overflow, accurate links and labels.

### Step 4: Complete separate views
Reuse shell for Projects, Research, Experience. Add only scoped project filtering/search. Verify current-route state, direct loads, refresh and browser history. Detailed READMEs and boards remain deferred.

Gate: all displayed navigation destinations exist; no dead controls or empty future routes.

### Step 5: Integrate real GitHub snapshots
Implement public-data fetch, validation, bounded failure handling, timestamps, calendar construction, and stored fallback. Separate GitHub language from curated technologies. Verify no private repository content or credential reaches generated output.

Gate: failure preserves valid prior data or produces honest absence; values are never synthesized.

### Step 6: Validate production artifacts
Run installed type/content checks and production build. Add focused tests for URL base handling, snapshot invalid/failure behavior, calendar dates/levels, and filter combinations/empty states. Avoid tests that merely assert decorative class names.

Use available browser tooling for keyboard, touch-sized viewport, no-JavaScript rendering, direct routes, graph scrolling, date inspection, search reset, and zoom. If browser infrastructure is unavailable, state the exact checks not run; do not claim visual QA passed. Report performance measurements with conditions.

Gate: required checks pass; unresolved content and tool limits are named.

### Step 7: Prepare handoff and deployment configuration
Provide local preview commands, asset/content editing instructions, Pages workflow, snapshot refresh instructions, and a short completed-vs-pending report. Separate setup needed in GitHub from code completeness. Deploy only in the identified authorized destination; record actual deployment URL/status if deployment is part of the agent's instruction.

Gate: reviewer can inspect the site and reproduce the build; no fabricated production-readiness claim.

## 12. Launch inputs still required

1. Target repository name and whether it is new or existing; custom domain if any.
2. Four to six selected projects and their display order. Candidates in section 6 can be used for discussion but are not yet final selections.
3. Preferred avatar/headshot, public contact email, LinkedIn URL, and final CV file.
4. Approved role dates, research entries/statuses, project summaries, and supported metrics.

Architecture can proceed without all editorial inputs. A public-ready site must not silently substitute invented content. The next design review should settle pinned work and the README/sidebar wording, followed by the Overview visual layout. Detailed README and Kanban design comes afterward.

## 13. Copyable build-agent instruction

Implement phase one of Abhay Harish Kashyap's portfolio using this specification. Use Astro static output, TypeScript, custom CSS tokens, and GitHub Pages-compatible routes. Build a GitHub-inspired dark profile shell with separate Overview, Projects, Research, and Experience views. Prioritize Overview; use narrow companion listings to make navigation functional. Use public GitHub metadata for abhayhk2001 through validated build-time snapshots. Keep curated claims and project selection separate from fetched metadata. Do not fabricate contributions, metrics, affiliations, repositories, or project progress.

Read repository instructions and preserve existing work. Work through the execution gates in section 11. Keep all core content readable without JavaScript; use small progressive enhancements only. Prepare the future project Markdown structure, but do not implement detailed README routes or Kanban boards in this phase. Use explicit missing-input handling from section 12. Validate production builds, base paths, direct navigation, responsive composition, accessible interactions, and GitHub failure paths. Report observed results and unresolved launch inputs. Do not overwrite or publish to an unidentified destination.

## 14. Primary references

- Astro islands architecture: https://docs.astro.build/en/concepts/islands/
- Astro content collections: https://docs.astro.build/en/guides/content-collections/
- Astro GitHub Pages deployment: https://docs.astro.build/en/guides/deploy/github/
- GitHub contribution schema: https://docs.github.com/en/graphql/reference/users
- GitHub GraphQL authentication: https://docs.github.com/en/graphql/guides/forming-calls-with-graphql
- Primer links/buttons accessibility: https://primer.style/accessibility/design-guidance/links-and-buttons/
- Associated published research: https://pmc.ncbi.nlm.nih.gov/articles/PMC10126698/
- Selected public repository metadata: GitHub REST /repos/abhayhk2001/{repository}, fetched 2026-10-14. Re-fetch at implementation time; data is a snapshot.

The original brief's colors and user preferences determine the design direction. Layout sizes, budgets, content order, and initial interaction choices are proposed implementation defaults, not claims that GitHub uses those exact values.

