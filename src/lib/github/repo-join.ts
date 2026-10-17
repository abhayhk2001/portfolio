/**
 * Join curated project records with verified repository metadata from a
 * sanitized GitHub snapshot. Metrics appear only when a snapshot entry
 * exists for the project's configured repository; nothing is synthesized.
 */
import type { GitHubSnapshot, RepoSnapshot } from './snapshot-schema';

export interface RepoMetrics {
  fullName: string;
  name: string;
  description: string | undefined;
  language: string | null;
  stars: number;
  forks: number;
  archived: boolean;
  htmlUrl: string;
}

export function findRepoMetrics(
  repository: string | undefined,
  snapshot: GitHubSnapshot | undefined,
): RepoMetrics | undefined {
  if (repository === undefined || snapshot === undefined) return undefined;
  const repo: RepoSnapshot | undefined = snapshot.repositories.repositories.find(
    (candidate) => candidate.fullName.toLowerCase() === repository.toLowerCase(),
  );
  if (repo === undefined) return undefined;
  return {
    fullName: repo.fullName,
    name: repo.name,
    description: repo.description,
    language: repo.language,
    stars: repo.stars,
    forks: repo.forks,
    archived: repo.archived,
    htmlUrl: repo.htmlUrl,
  };
}
