/**
 * Pure snapshot assembly for the GitHub sync command. Unit-tested; no
 * network or filesystem access here.
 */
import {
  githubSnapshotSchema,
  snapshotForUsername,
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
 * fall back to the same account's previous section with its original fetchedAt.
 * Both sections are required to write a complete snapshot.
 */
export function buildSnapshot(input: BuildSnapshotInput): GitHubSnapshot {
  const previous = snapshotForUsername(input.previous, input.username);

  const repositories = input.repositories ?? previous?.repositories;
  if (repositories === undefined) {
    throw new Error(`no repository section available for ${input.username}. Nothing was written.`);
  }
  const contributions = input.contributions ?? previous?.contributions;
  if (contributions === undefined) {
    throw new Error(`no contributions section available for ${input.username}. Nothing was written.`);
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
