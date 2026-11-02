/**
 * Sanitizers for raw GitHub API responses. Everything that is not an
 * approved public field is dropped here; these functions are pure and
 * unit-tested with hand-written fixtures (no network in tests).
 *
 * Failures throw `SanitizeError` — the caller keeps the last good
 * snapshot and never substitutes fabricated values.
 */
import {
  levelForCount,
  type ContributionDay,
  type RepoSnapshot,
} from './snapshot-schema';

export class SanitizeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SanitizeError';
  }
}

const REQUIRED_REPO_FIELDS = [
  'full_name',
  'name',
  'stargazers_count',
  'forks_count',
  'archived',
  'html_url',
] as const;

export interface RepoApiShape {
  full_name?: unknown;
  name?: unknown;
  description?: unknown;
  language?: unknown;
  stargazers_count?: unknown;
  forks_count?: unknown;
  archived?: unknown;
  html_url?: unknown;
  private?: unknown;
}

/**
 * Validate and reduce a GET /repos/{owner}/{repo} response to the public
 * allowlist. Rejects private repositories, missing fields, non-numeric
 * counters, and name mismatches against the expected full name.
 */
export function sanitizeRepo(raw: unknown, expectedFullName: string): RepoSnapshot {
  if (typeof raw !== 'object' || raw === null) {
    throw new SanitizeError('repository response is not an object');
  }
  const repo = raw as RepoApiShape;
  if (repo.private === true) {
    throw new SanitizeError('repository is private; refusing to snapshot it');
  }
  for (const field of REQUIRED_REPO_FIELDS) {
    if (repo[field] === undefined || repo[field] === null) {
      throw new SanitizeError(`repository response missing "${field}"`);
    }
  }
  if (repo.full_name !== expectedFullName) {
    throw new SanitizeError(`expected repository "${expectedFullName}", got "${String(repo.full_name)}"`);
  }
  const stars = repo.stargazers_count;
  const forks = repo.forks_count;
  if (typeof stars !== 'number' || !Number.isInteger(stars) || stars < 0) {
    throw new SanitizeError('stargazers_count must be a nonnegative integer');
  }
  if (typeof forks !== 'number' || !Number.isInteger(forks) || forks < 0) {
    throw new SanitizeError('forks_count must be a nonnegative integer');
  }
  if (typeof repo.name !== 'string' || repo.name.length === 0) {
    throw new SanitizeError('name must be a non-empty string');
  }
  if (typeof repo.html_url !== 'string' || !repo.html_url.startsWith('https://github.com/')) {
    throw new SanitizeError('html_url must be a github.com URL');
  }
  if (typeof repo.archived !== 'boolean') {
    throw new SanitizeError('archived must be a boolean');
  }
  let description: string | undefined;
  if (repo.description !== undefined && repo.description !== null) {
    if (typeof repo.description !== 'string' || repo.description.length > 500) {
      throw new SanitizeError('description must be a string of at most 500 characters');
    }
    description = repo.description;
  }
  let language: string | null = null;
  if (repo.language !== undefined && repo.language !== null) {
    if (typeof repo.language !== 'string' || repo.language.length === 0 || repo.language.length > 50) {
      throw new SanitizeError('language must be a string of at most 50 characters');
    }
    language = repo.language;
  }
  return {
    fullName: repo.full_name,
    name: repo.name,
    ...(description !== undefined ? { description } : {}),
    language,
    stars,
    forks,
    archived: repo.archived,
    htmlUrl: repo.html_url,
  };
}

export interface GraphQLDayShape {
  date?: unknown;
  contributionCount?: unknown;
}

export interface GraphQLWeekShape {
  contributionDays?: unknown;
}

export interface GraphQLCalendarShape {
  totalContributions?: unknown;
  weeks?: unknown;
}

export interface GraphQLContributionsShape {
  data?: { user?: { login?: unknown; contributionsCollection?: { contributionCalendar?: unknown } } };
  errors?: unknown;
}

/**
 * Validate and reduce the GraphQL contributions response to daily
 * records. Rejects GraphQL errors (even under HTTP 200), login
 * mismatches, negative counts, invalid dates, and empty calendars.
 */
export function sanitizeContributions(
  raw: unknown,
  expectedLogin: string,
): { period: { from: string; to: string }; total: number; days: ContributionDay[] } {
  if (typeof raw !== 'object' || raw === null) {
    throw new SanitizeError('GraphQL response is not an object');
  }
  const response = raw as GraphQLContributionsShape;
  if (response.errors !== undefined) {
    throw new SanitizeError(`GraphQL returned errors: ${JSON.stringify(response.errors).slice(0, 300)}`);
  }
  const calendar = (response.data?.user?.contributionsCollection?.contributionCalendar ??
    undefined) as GraphQLCalendarShape | undefined;
  if (calendar === undefined) {
    throw new SanitizeError('GraphQL response missing contributionCalendar');
  }
  if (response.data?.user?.login !== expectedLogin) {
    throw new SanitizeError(
      `GraphQL response is for "${String(response.data?.user?.login ?? 'unknown')}", expected "${expectedLogin}"`,
    );
  }
  const total = calendar.totalContributions;
  if (typeof total !== 'number' || !Number.isInteger(total) || total < 0) {
    throw new SanitizeError('totalContributions must be a nonnegative integer');
  }
  if (!Array.isArray(calendar.weeks) || calendar.weeks.length === 0) {
    throw new SanitizeError('weeks must be a non-empty array');
  }
  const days: ContributionDay[] = [];
  let previousDate = '';
  for (const weekRaw of calendar.weeks as GraphQLWeekShape[]) {
    if (!Array.isArray(weekRaw?.contributionDays)) {
      throw new SanitizeError('week missing contributionDays');
    }
    for (const dayRaw of weekRaw.contributionDays as GraphQLDayShape[]) {
      const date = dayRaw.date;
      const count = dayRaw.contributionCount;
      if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        throw new SanitizeError(`invalid contribution date: ${String(date)}`);
      }
      if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) {
        throw new SanitizeError(`invalid contribution count for ${date}: ${String(count)}`);
      }
      if (previousDate !== '' && date <= previousDate) {
        throw new SanitizeError('contribution days must be strictly increasing');
      }
      previousDate = date;
      days.push({ date, count, level: levelForCount(count) });
    }
  }
  if (days.length === 0) {
    throw new SanitizeError('no contribution days in response');
  }
  const daySum = days.reduce((sum, day) => sum + day.count, 0);
  if (daySum !== total) {
    throw new SanitizeError(`total ${total} does not match day sum ${daySum}`);
  }
  const first = days[0];
  const last = days[days.length - 1];
  if (first === undefined || last === undefined) {
    throw new SanitizeError('empty contribution days');
  }
  return { period: { from: first.date, to: last.date }, total, days };
}
