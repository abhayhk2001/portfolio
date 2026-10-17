---
# One project Markdown file per project. The filename is the slug:
#   src/content/projects/<slug>.md
# Body text below the frontmatter is reserved for a future README page
# and is not rendered yet. Leave it empty.

title: "Untitled project"
# What the project does and why it matters (about 25–45 words).
summary: "Describe the project in one or two sentences."
category: software        # software | systems | research | data
technologies: []          # 1–3 labels, e.g. ["Python", "PyTorch"]; required before publishing

publication: draft        # draft | published | archived (editorial state)
lifecycle: planned        # planned | active | paused | completed (work state)

featured: false           # show on the Overview "Pinned work" section
# featuredOrder: 1        # required when featured: true; 1–6, unique
sortOrder: 1000           # listing order; lower = earlier (0–10000)
updatedAt: "1970-01-01"   # set automatically by `npm run project:new`; keep as an ISO date

links: []                 # up to 6; see example below
#   - kind: code          # code | paper | demo | site | docs | github | linkedin | other
#     label: "Code"
#     url: https://example.com/repo

# repository: "owner/repo"   # public repository name; metadata comes only from a GitHub snapshot
# supportedOutcome: ""       # one supported outcome with context (optional)
# cover: ./cover.png         # optional card image, relative to this file; store next to it (outside public/)

# tasks:                     # optional future task tracking; validated but no UI yet
#   - title: "First task"
#     status: backlog        # backlog | in-progress | done

# detailReady: false         # reserved for the future README detail route
---

<!-- Project README body: reserved for the future project detail page. -->
