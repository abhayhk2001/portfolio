/**
 * Public view-model projection: pure transforms from raw entry data to
 * visitor-facing records. No `astro:content` imports here — this module is
 * also used by scripts and unit tests. Everything returned is derived from
 * `publication: "published"` records only; draft and archived records can
 * never reach the output through these functions.
 */
import type {
  Category,
  ExperienceData,
  Link,
  LifecycleStatus,
  ProjectData,
  PublicationStatus,
  ResearchData,
  Task,
} from './schemas';

export type { Category } from './schemas';

/** An authored image resolved by the content layer (Astro image metadata). */
export type AuthoredImage = import('astro').ImageMetadata;

export interface ProjectView {
  slug: string;
  title: string;
  summary: string;
  category: Category;
  technologies: string[];
  publication: PublicationStatus;
  lifecycle: LifecycleStatus;
  featured: boolean;
  featuredOrder?: number | undefined;
  sortOrder: number;
  updatedAt: Date;
  links: Link[];
  repository?: string | undefined;
  supportedOutcome?: string | undefined;
  cover?: AuthoredImage | undefined;
  coverAlt?: string | undefined;
  tasks: Task[];
  detailReady: boolean;
}

export interface ResearchView {
  slug: string;
  title: string;
  authors: string[];
  year: number;
  venue?: string | undefined;
  status: ResearchData['status'];
  doi?: string | undefined;
  paperUrl?: string | undefined;
  codeUrl?: string | undefined;
  projectSlug?: string | undefined;
  summary?: string | undefined;
}

export interface ExperienceView {
  slug: string;
  kind: ExperienceData['kind'];
  organization: string;
  title: string;
  location?: string | undefined;
  startDate: Date;
  endDate?: Date | undefined;
  brief: string;
  roles?: ExperienceData['roles'];
  summary: string[];
  links: Link[];
}

export type ProjectEntryLike = {
  slug: string;
  data: ProjectData & { cover?: AuthoredImage | undefined; coverAlt?: string | undefined };
};

export function toProjectView(entry: ProjectEntryLike): ProjectView {
  return { ...entry.data, slug: entry.slug };
}

/** Only published records; deterministic listing order. */
export function selectPublishedProjects(entries: ProjectEntryLike[]): ProjectView[] {
  return sortProjects(
    entries.filter((entry) => entry.data.publication === 'published').map(toProjectView),
  );
}

/**
 * Deterministic listing order: sortOrder ascending, then title, then slug.
 * Featured placement on the Overview is separate (see selectFeatured).
 */
export function sortProjects(projects: ProjectView[]): ProjectView[] {
  return [...projects].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    const title = a.title.localeCompare(b.title, 'en');
    if (title !== 0) return title;
    return a.slug.localeCompare(b.slug, 'en');
  });
}

/** Published + featured, ordered by featuredOrder ascending. */
export function selectFeatured(projects: ProjectView[]): ProjectView[] {
  return projects
    .filter((project) => project.featured && project.featuredOrder !== undefined)
    .sort((a, b) => (a.featuredOrder as number) - (b.featuredOrder as number));
}

export type ResearchEntryLike = {
  slug: string;
  data: ResearchData;
};

/** Published research, newest first, then title. */
export function selectPublishedResearch(entries: ResearchEntryLike[]): ResearchView[] {
  return entries
    .filter((entry) => entry.data.publication === 'published')
    .map((entry) => ({ ...entry.data, slug: entry.slug }))
    .sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year;
      const title = a.title.localeCompare(b.title, 'en');
      if (title !== 0) return title;
      return a.slug.localeCompare(b.slug, 'en');
    });
}

export type ExperienceEntryLike = {
  slug: string;
  data: ExperienceData;
};

/** Published experience, most recent startDate first. */
export function selectPublishedExperience(entries: ExperienceEntryLike[]): ExperienceView[] {
  return entries
    .filter((entry) => entry.data.publication === 'published')
    .map(({ slug, data }) => ({ ...data, slug, brief: data.brief ?? data.summary[0]! }))
    .sort((a, b) => {
      const start = b.startDate.getTime() - a.startDate.getTime();
      if (start !== 0) return start;
      const org = a.organization.localeCompare(b.organization, 'en');
      if (org !== 0) return org;
      return a.slug.localeCompare(b.slug, 'en');
    });
}

/**
 * The best available real artifact for a project title link, by kind
 * priority. Returns undefined when the project has no evidence links;
 * the title then renders as plain text (no fabricated destination).
 */
const PRIMARY_LINK_PRIORITY: Link['kind'][] = ['code', 'paper', 'demo', 'site', 'docs', 'github', 'linkedin', 'other'];

export function primaryLink(project: ProjectView): Link | undefined {
  for (const kind of PRIMARY_LINK_PRIORITY) {
    const link = project.links.find((candidate) => candidate.kind === kind);
    if (link !== undefined) return link;
  }
  return undefined;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  software: 'Software',
  systems: 'Systems',
  research: 'Research',
  data: 'Data',
};

export const LIFECYCLE_LABELS: Record<LifecycleStatus, string> = {
  planned: 'Planned',
  active: 'Active',
  paused: 'Paused',
  completed: 'Completed',
};

export const RESEARCH_STATUS_LABELS: Record<ResearchData['status'], string> = {
  published: 'Published',
  accepted: 'Accepted',
  submitted: 'Submitted',
  preprint: 'Preprint',
  'in-progress': 'In progress',
};
