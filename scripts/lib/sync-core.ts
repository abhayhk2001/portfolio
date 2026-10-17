/**
 * Pure snapshot assembly for the GitHub sync command. Unit-tested; no
 * network or filesystem access here.
 */
import {
  githubSnapshotSchema,
  type ContributionsSnapshot,
  type GitHubSnapshot,
  type RepoSnapshot,
} from '../../src/lib/github/snapshot-schema';

export interface BuildSnapshotInput {
  username: string;
  /** ISO timestamp for the overall fetchedAt marker. */
  now: string;
  previous: GitHubSnapshot | undefined;
  repositories:
    | { fetchedAt: string; repositories: RepoSnapshot[] }
    | undefined;
  contributions: ContributionsSnapshot | undefined;
}

/**
 * Compose a new snapshot from per-section fetches. Sections that failed
 * fall back to the previous snapshot's section (with its original
 * fetchedAt) so a failure never replaces valid data with empty data.
 * Throws when no usable section exists at all.
 */
export function buildSnapshot(input: BuildSnapshotInput): GitHubSnapshot {
  const previousRepos = input.previous?.repositories;
  const previousContrib = input.previous?.contributions;

  const repositories = input.repositories ?? previousRepos;
  if (repositories === undefined) {
    throw new Error('no repository section available (fetch failed and no previous snapshot exists)');
  }
  const contributions = input.contributions ?? previousContrib;
  if (contributions === undefined) {
    throw new Error('no contributions section available (fetch failed and no previous snapshot exists)');
  }

  const candidate: unknown = {
    schemaVersion: 1,
    fetchedAt: input.now,
    username: input.username,
    repositories,
    contributions,
  };
  return githubSnapshotSchema.parse(candidate);
}
