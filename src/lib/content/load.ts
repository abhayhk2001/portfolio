/**
 * Build-time content loading for pages. The only module that touches
 * `astro:content` collection access.
 *
 * In skeleton mode these functions return empty results without touching
 * the collections at all, so authored files (and their assets) are never
 * processed or emitted.
 *
 * In content mode, cross-record invariants are re-checked here (defense in
 * depth on top of `npm run content:validate`) and violations fail the build.
 */
import { getCollection } from 'astro:content';
import { resolveGitHubEnabled, resolvePresentationMode, siteConfig } from '../../site.config';
import { loadSnapshot } from '../github/snapshot-store';
import { findRepoMetrics, type RepoMetrics } from '../github/repo-join';
import { checkFeaturedRules, checkProjectReferences, checkPublishReadiness } from './rules';
import {
  selectFeatured,
  selectPublishedExperience,
  selectPublishedProjects,
  selectPublishedResearch,
  type ExperienceView,
  type ProjectView,
  type ResearchView,
} from './views';

export interface ProfileRecord {
  name: string;
  username: string;
  headline: string;
  bio: string[];
  location?: string | undefined;
  email?: string | undefined;
  cvFile?: string | undefined;
  links: import('./schemas').Link[];
  affiliations: { label: string; url?: string | undefined }[];
  readmeIntro: string;
  readmeInterests: string[];
  avatar?: import('astro').ImageMetadata | undefined;
}

export interface ContentBundle {
  profile: ProfileRecord | undefined;
  projects: ProjectView[];
  featured: ProjectView[];
  research: ResearchView[];
  experience: ExperienceView[];
  /** Verified repository metadata from the sanitized snapshot, keyed by project slug. */
  repoMetrics: Map<string, RepoMetrics>;
}

function assertCrossRecordInvariants(projects: ProjectView[], research: ResearchView[]): void {
  const errors = [
    ...checkFeaturedRules(projects),
    ...checkProjectReferences(projects, research),
    ...checkPublishReadiness(projects),
  ];
  if (errors.length > 0) {
    throw new Error(`Content invariants violated:\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
}

export async function loadContentBundle(): Promise<ContentBundle> {
  const empty: ContentBundle = {
    profile: undefined,
    projects: [],
    featured: [],
    research: [],
    experience: [],
    repoMetrics: new Map(),
  };
  if (resolvePresentationMode() !== 'content') return empty;

  const [projectEntries, researchEntries, experienceEntries, profileEntries] =
    await Promise.all([
      getCollection('projects'),
      getCollection('research'),
      getCollection('experience'),
      getCollection('profile'),
    ]);

  const projects = selectPublishedProjects(
    projectEntries.map((entry) => ({ slug: entry.id, data: entry.data })),
  );
  const research = selectPublishedResearch(
    researchEntries.map((entry) => ({ slug: entry.id, data: entry.data })),
  );
  const experience = selectPublishedExperience(
    experienceEntries.map((entry) => ({ slug: entry.id, data: entry.data })),
  );

  assertCrossRecordInvariants(projects, research);

  // Verified GitHub metadata join (disabled adapter yields no snapshot).
  const rawSnapshot = resolveGitHubEnabled() ? loadSnapshot() : undefined;
  const snapshot =
    rawSnapshot !== undefined && rawSnapshot.username === siteConfig.github.username
      ? rawSnapshot
      : undefined;
  const repoMetrics = new Map<string, RepoMetrics>();
  for (const project of projects) {
    const metrics = findRepoMetrics(project.repository, snapshot);
    if (metrics !== undefined) repoMetrics.set(project.slug, metrics);
  }

  const profileEntry = profileEntries[0];
  const profile: ProfileRecord | undefined =
    profileEntry !== undefined
      ? {
          name: profileEntry.data.name,
          username: profileEntry.data.username,
          headline: profileEntry.data.headline,
          bio: profileEntry.data.bio,
          location: profileEntry.data.location,
          email: profileEntry.data.email,
          cvFile: profileEntry.data.cvFile,
          links: profileEntry.data.links,
          affiliations: profileEntry.data.affiliations,
          readmeIntro: profileEntry.data.readmeIntro,
          readmeInterests: profileEntry.data.readmeInterests,
          avatar: profileEntry.data.avatar,
        }
      : undefined;

  return {
    profile,
    projects,
    featured: selectFeatured(projects),
    research,
    experience,
    repoMetrics,
  };
}
