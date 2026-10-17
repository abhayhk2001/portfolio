/**
 * Cross-record content rules, shared by the offline `content:validate`
 * script and the build-time view projection. Pure functions only.
 */
import type { PublicationStatus } from './schemas';

export interface RuleProject {
  slug: string;
  publication: PublicationStatus;
  featured: boolean;
  featuredOrder?: number | undefined;
}

export interface RuleResearch {
  slug: string;
  projectSlug?: string | undefined;
}

export const MAX_FEATURED = 6;

/**
 * Featured-order rules:
 * - a featured record must have a featuredOrder (1..6),
 * - a featuredOrder may only be set on featured records,
 * - featuredOrder values must be unique across all records,
 * - at most 6 published featured records.
 */
export function checkFeaturedRules(projects: RuleProject[]): string[] {
  const errors: string[] = [];
  const seenOrders = new Map<number, string>();

  for (const project of projects) {
    const hasOrder = project.featuredOrder !== undefined;
    if (project.featured && !hasOrder) {
      errors.push(`project "${project.slug}": featured: true requires a featuredOrder (1–${MAX_FEATURED})`);
    }
    if (!project.featured && hasOrder) {
      errors.push(`project "${project.slug}": featuredOrder is set but featured is false`);
    }
    if (hasOrder) {
      const order = project.featuredOrder as number;
      const existing = seenOrders.get(order);
      if (existing !== undefined) {
        errors.push(
          `project "${project.slug}": featuredOrder ${order} duplicates "${existing}" (featuredOrder must be unique)`,
        );
      } else {
        seenOrders.set(order, project.slug);
      }
    }
  }

  const publishedFeatured = projects.filter(
    (project) => project.featured && project.publication === 'published',
  );
  if (publishedFeatured.length > MAX_FEATURED) {
    errors.push(
      `at most ${MAX_FEATURED} published projects may be featured; found ${publishedFeatured.length}`,
    );
  }
  return errors;
}

/** Research entries must not reference missing projects (dangling references). */
export function checkProjectReferences(
  projects: RuleProject[],
  research: RuleResearch[],
): string[] {
  const slugs = new Set(projects.map((project) => project.slug));
  const errors: string[] = [];
  for (const entry of research) {
    if (entry.projectSlug !== undefined && !slugs.has(entry.projectSlug)) {
      errors.push(
        `research "${entry.slug}": projectSlug "${entry.projectSlug}" does not match any project file`,
      );
    }
  }
  return errors;
}

/** Slug format is validated by the schema; scripts re-check file-derived slugs. */
export function checkSlugFormat(slugs: string[]): string[] {
  const pattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const errors: string[] = [];
  for (const slug of slugs) {
    if (!pattern.test(slug)) {
      errors.push(
        `slug "${slug}" is invalid: use lowercase letters, digits, and single hyphens (a-z0-9-)`,
      );
    }
  }
  return errors;
}

/**
 * Publish readiness: a published record must carry at least one technology
 * label. Drafts may be empty while being written.
 */
export function checkPublishReadiness(
  projects: { slug: string; publication: PublicationStatus; technologies: string[] }[],
): string[] {
  const errors: string[] = [];
  for (const project of projects) {
    if (project.publication === 'published' && project.technologies.length === 0) {
      errors.push(
        `project "${project.slug}": published records require at least one technology label`,
      );
    }
  }
  return errors;
}
