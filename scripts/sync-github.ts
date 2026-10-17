/**
 * Build-time GitHub snapshot synchronization: `npm run github:sync`.
 *
 * Fetches public metadata for the configured repository allowlist (REST)
 * and the public contribution calendar (GraphQL), sanitizes both against
 * the allowlist in src/lib/github/sanitize.ts, validates the composed
 * snapshot against the schema in src/lib/github/snapshot-schema.ts, and
 * writes it atomically to src/data/github-snapshot.json.
 *
 * This is an explicit command — the build never performs network access,
 * regardless of the github.enabled flag. Credentials are read only from
 * the configured environment variable and never logged or persisted.
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { siteConfig } from '../src/site.config';
import { sanitizeContributions, sanitizeRepo, SanitizeError } from '../src/lib/github/sanitize';
import {
  githubSnapshotSchema,
  type ContributionsSnapshot,
  type GitHubSnapshot,
  type RepoSnapshot,
} from '../src/lib/github/snapshot-schema';
import { buildSnapshot } from './lib/sync-core';

const SNAPSHOT_PATH = resolve(process.cwd(), 'src', 'data', 'github-snapshot.json');
const REQUEST_TIMEOUT_MS = 15_000;
const RETRIABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);

type FetchFn = typeof fetch;

export interface SyncDeps {
  fetchFn: FetchFn;
  readSnapshot: () => GitHubSnapshot | undefined;
  writeSnapshot: (snapshot: GitHubSnapshot) => void;
  now: () => string;
}

function log(message: string): void {
  console.log(`[github:sync] ${message}`);
}

function readSnapshot(): GitHubSnapshot | undefined {
  try {
    const raw = readFileSync(SNAPSHOT_PATH, 'utf8');
    return githubSnapshotSchema.parse(JSON.parse(raw));
  } catch {
    return undefined;
  }
}

function writeSnapshot(snapshot: GitHubSnapshot): void {
  mkdirSync(dirname(SNAPSHOT_PATH), { recursive: true });
  const temporary = `${SNAPSHOT_PATH}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(snapshot, null, 2)}\n`);
  renameSync(temporary, SNAPSHOT_PATH);
}

/** Bounded fetch with at most one retry for transient network/5xx failures. */
async function fetchWithRetry(
  fetchFn: FetchFn,
  url: string,
  init: RequestInit,
): Promise<Response> {
  const attempts = 2;
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetchFn(url, {
        ...init,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (RETRIABLE_STATUS.has(response.status) && attempt === 0) {
        lastError = new Error(`HTTP ${response.status} from ${url}`);
        continue;
      }
      return response;
    } catch (error) {
      lastError = error;
      if (attempt === 0) continue;
    }
  }
  throw new Error(`request to ${url} failed after retries: ${String(lastError)}`);
}

async function fetchRepositories(
  fetchFn: FetchFn,
  token: string,
  repositories: string[],
): Promise<{ fetchedAt: string; repositories: RepoSnapshot[] }> {
  const fetched: RepoSnapshot[] = [];
  for (const fullName of repositories) {
    const response = await fetchWithRetry(
      fetchFn,
      `https://api.github.com/repos/${fullName}`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
          'X-GitHub-Api-Version': '2022-11-28',
        },
      },
    );
    if (response.status === 404) {
      throw new Error(`repository ${fullName} not found (404)`);
    }
    if (!response.ok) {
      throw new Error(`GET /repos/${fullName} failed: HTTP ${response.status}`);
    }
    const raw: unknown = await response.json();
    fetched.push(sanitizeRepo(raw, fullName));
  }
  return { fetchedAt: new Date().toISOString(), repositories: fetched };
}

async function fetchContributions(
  fetchFn: FetchFn,
  token: string,
  username: string,
  weeks: number,
): Promise<ContributionsSnapshot> {
  const to = new Date();
  const from = new Date(to);
  from.setUTCDate(from.getUTCDate() - from.getUTCDay() - (weeks - 1) * 7);
  const response = await fetchWithRetry(fetchFn, 'https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query: `
        query ($login: String!, $from: DateTime!, $to: DateTime!) {
          user(login: $login) {
            login
            contributionsCollection(from: $from, to: $to) {
              contributionCalendar {
                totalContributions
                weeks {
                  contributionDays {
                    date
                    contributionCount
                  }
                }
              }
            }
          }
        }
      `,
      variables: {
        login: username,
        from: from.toISOString(),
        to: to.toISOString(),
      },
    }),
  });
  if (!response.ok) {
    throw new Error(`GraphQL contributions query failed: HTTP ${response.status}`);
  }
  const raw: unknown = await response.json();
  const result = sanitizeContributions(raw, username);
  return { fetchedAt: new Date().toISOString(), ...result };
}

export async function runSync(config = siteConfig, deps?: Partial<SyncDeps>): Promise<void> {
  const fetchFn = deps?.fetchFn ?? fetch;
  const read = deps?.readSnapshot ?? readSnapshot;
  const write = deps?.writeSnapshot ?? writeSnapshot;
  const now = deps?.now ?? (() => new Date().toISOString());

  if (!config.github.enabled) {
    log('note: github.enabled is false — the snapshot will be written but not rendered. Set github.enabled: true in src/site.config.ts to use it.');
  }

  const token = process.env[config.github.tokenEnv];
  if (token === undefined || token === '') {
    throw new Error(
      `${config.github.tokenEnv} is not set. Provide a read-only token, e.g. GITHUB_TOKEN=... npm run github:sync. See docs/content-authoring.md.`,
    );
  }

  const previous = read();
  let repositories: { fetchedAt: string; repositories: RepoSnapshot[] } | undefined;
  let contributions: ContributionsSnapshot | undefined;

  try {
    repositories = await fetchRepositories(
      fetchFn,
      token,
      config.github.repositories,
    );
  } catch (error) {
    log(`repositories fetch failed: ${String(error)}`);
    if (previous?.repositories !== undefined) {
      log(`keeping previous repositories section (fetched ${previous.repositories.fetchedAt})`);
    }
  }

  try {
    contributions = await fetchContributions(
      fetchFn,
      token,
      config.github.username,
      config.github.contributionWeeks,
    );
  } catch (error) {
    log(`contributions fetch failed: ${String(error)}`);
    if (previous?.contributions !== undefined) {
      log(`keeping previous contributions section (fetched ${previous.contributions.fetchedAt})`);
    }
  }

  if (repositories === undefined && contributions === undefined) {
    throw new SanitizeError('both sections failed to fetch and no valid previous snapshot exists — nothing was written');
  }

  const snapshot = buildSnapshot({
    username: config.github.username,
    now: now(),
    previous,
    repositories,
    contributions,
  });
  write(snapshot);
  log(
    `snapshot written to src/data/github-snapshot.json ` +
      `(repos: ${snapshot.repositories.repositories.length}, days: ${snapshot.contributions.days.length}, total: ${snapshot.contributions.total})`,
  );
}

const isMain = process.argv[1] !== undefined && process.argv[1].endsWith('sync-github.ts');
if (isMain) {
  runSync().catch((error: unknown) => {
    console.error(`[github:sync] failed: ${String(error)}`);
    process.exitCode = 1;
  });
}
