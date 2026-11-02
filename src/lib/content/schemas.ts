/**
 * Shared content schemas (zod v4).
 *
 * Used by:
 * - `src/content.config.ts` at build time (Astro validates every entry),
 * - `scripts/validate-content.ts` for offline validation.
 *
 * Keep this module free of Astro-specific imports (no `astro:content`),
 * so plain Node scripts can import it. Image fields (cover, avatar) are
 * attached in `src/content.config.ts` via `image()` and validated as plain
 * relative paths in scripts.
 */
import { z } from 'zod';

export const PUBLICATION_STATUSES = ['draft', 'published', 'archived'] as const;
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];

export const LIFECYCLE_STATUSES = ['planned', 'active', 'paused', 'completed'] as const;
export type LifecycleStatus = (typeof LIFECYCLE_STATUSES)[number];

export const CATEGORIES = ['software', 'systems', 'research', 'data'] as const;
export type Category = (typeof CATEGORIES)[number];

export const LINK_KINDS = [
  'code',
  'paper',
  'demo',
  'site',
  'docs',
  'github',
  'linkedin',
  'other',
] as const;
export type LinkKind = (typeof LINK_KINDS)[number];

export const TASK_STATUSES = ['backlog', 'in-progress', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const RESEARCH_STATUSES = [
  'published',
  'accepted',
  'submitted',
  'preprint',
  'in-progress',
] as const;
export type ResearchStatus = (typeof RESEARCH_STATUSES)[number];

export const EXPERIENCE_KINDS = ['role', 'education'] as const;
export type ExperienceKind = (typeof EXPERIENCE_KINDS)[number];

/** Absolute http(s) URL or a site-relative path starting with "/". */
export const urlOrPathSchema = z.union([z.url(), z.string().startsWith('/')]);

/** A curated hyperlink with a semantic kind. */
export const linkSchema = z.object({
  kind: z.enum(LINK_KINDS),
  label: z.string().min(1).max(40),
  url: urlOrPathSchema,
});

export type Link = z.infer<typeof linkSchema>;

/**
 * Optional future task tracking (read-only backlog/in-progress/done).
 * Validated but intentionally rendered nowhere yet.
 */
export const taskSchema = z.object({
  title: z.string().min(1).max(140),
  status: z.enum(TASK_STATUSES),
  createdAt: z.coerce.date().optional(),
  updatedAt: z.coerce.date().optional(),
});

export type Task = z.infer<typeof taskSchema>;

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** One project Markdown file with YAML frontmatter; body reserved for a future README. */
export const projectDataSchema = z.object({
  title: z.string().min(1).max(80),
  summary: z.string().min(1).max(240),
  category: z.enum(CATEGORIES),
  /** Drafts may have none yet; a published project needs at least one. */
  technologies: z.array(z.string().min(1).max(24)).min(0).max(3),
  /** Editorial publication state; independent from `lifecycle`. */
  publication: z.enum(PUBLICATION_STATUSES).default('draft'),
  /** Work lifecycle state; independent from `publication`. */
  lifecycle: z.enum(LIFECYCLE_STATUSES).default('planned'),
  featured: z.boolean().default(false),
  featuredOrder: z.number().int().min(1).max(6).optional(),
  sortOrder: z.number().int().min(0).max(10000).default(1000),
  updatedAt: z.coerce.date(),
  links: z.array(linkSchema).max(6).default([]),
  /** owner/name of the public repository, joined later with a GitHub snapshot. */
  repository: z
    .string()
    .regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/)
    .optional(),
  supportedOutcome: z.string().min(1).max(280).optional(),
  tasks: z.array(taskSchema).default([]),
  /** Reserved for the future README detail route; no route exists yet. */
  detailReady: z.boolean().default(false),
});

export type ProjectData = z.infer<typeof projectDataSchema>;

export const researchDataSchema = z.object({
  title: z.string().min(1).max(200),
  authors: z.array(z.string().min(1).max(80)).min(1),
  year: z.number().int().min(1900).max(2100),
  venue: z.string().max(120).optional(),
  status: z.enum(RESEARCH_STATUSES),
  doi: z.string().min(1).max(200).optional(),
  paperUrl: z.url().optional(),
  codeUrl: z.url().optional(),
  /** Must reference an existing project file; dangling references are build errors. */
  projectSlug: z.string().min(1).max(100).optional(),
  summary: z.string().min(1).max(280).optional(),
  publication: z.enum(PUBLICATION_STATUSES).default('draft'),
});

export type ResearchData = z.infer<typeof researchDataSchema>;

export const experienceDataSchema = z
  .object({
    kind: z.enum(EXPERIENCE_KINDS),
    organization: z.string().min(1).max(120),
    title: z.string().min(1).max(120),
    location: z.string().max(120).optional(),
    startDate: z.coerce.date(),
    endDate: z.coerce.date().optional(),
    summary: z.array(z.string().min(1).max(280)).min(1).max(6),
    links: z.array(linkSchema).max(4).default([]),
    publication: z.enum(PUBLICATION_STATUSES).default('draft'),
  })
  .superRefine((data, ctx) => {
    if (data.endDate !== undefined && data.endDate.getTime() < data.startDate.getTime()) {
      ctx.addIssue({
        code: 'custom',
        message: 'endDate must not be before startDate',
        path: ['endDate'],
      });
    }
  });

export type ExperienceData = z.infer<typeof experienceDataSchema>;

export const profileDataSchema = z.object({
  name: z.string().min(1).max(80),
  username: z.string().min(1).max(40),
  headline: z.string().min(1).max(120),
  bio: z.array(z.string().min(1).max(200)).min(1).max(3),
  location: z.string().min(1).max(120).optional(),
  email: z.email().optional(),
  /**
   * CV file path relative to profile.yaml (e.g. ./cv.pdf). The file lives
   * next to the authored content, outside public/, and is only emitted in
   * content mode. Omit until a CV is supplied.
   */
  cvFile: z
    .string()
    .regex(/^\.\/[A-Za-z0-9_./-]+\.pdf$/, 'cvFile must be a relative .pdf path')
    .optional(),
  links: z.array(linkSchema).max(8).default([]),
  affiliations: z
    .array(z.object({ label: z.string().min(1).max(80), url: z.url().optional() }))
    .max(8)
    .default([]),
  /** Short introduction rendered in the Overview README panel. */
  readmeIntro: z.string().min(1).max(700),
  /** Two or three interests rendered in the Overview README panel. */
  readmeInterests: z.array(z.string().min(1).max(120)).min(1).max(3),
});
