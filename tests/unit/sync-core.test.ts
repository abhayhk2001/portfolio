import { describe, expect, it } from 'vitest';
import { buildSnapshot } from '../../scripts/lib/sync-core';
import type { GitHubSnapshot } from '../../src/lib/github/snapshot-schema';

const REPOS = {
  fetchedAt: '2026-10-17T00:00:00.000Z',
  repositories: [
    {
      fullName: 'abhayhk2001/example',
      name: 'example',
      description: undefined,
      language: null,
      stars: 1,
      forks: 0,
      archived: false,
      htmlUrl: 'https://github.com/abhayhk2001/example',
    },
  ],
};

const CONTRIBUTIONS = {
  fetchedAt: '2026-10-17T00:00:00.000Z',
  period: { from: '2025-10-12', to: '2025-10-13' },
  total: 2,
  days: [
    { date: '2025-10-12', count: 2, level: 1 },
    { date: '2025-10-13', count: 0, level: 0 },
  ],
};

describe('buildSnapshot', () => {
  it('composes a valid snapshot from fresh sections', () => {
    const snapshot = buildSnapshot({
      username: 'abhayhk2001',
      now: '2026-10-17T12:00:00.000Z',
      previous: undefined,
      repositories: REPOS,
      contributions: CONTRIBUTIONS,
    });
    expect(snapshot.schemaVersion).toBe(1);
    expect(snapshot.username).toBe('abhayhk2001');
    expect(snapshot.fetchedAt).toBe('2026-10-17T12:00:00.000Z');
    expect(snapshot.contributions.total).toBe(2);
  });

  it('falls back to the previous section when a fetch failed, keeping its original fetchedAt', () => {
    const previous = buildSnapshot({
      username: 'abhayhk2001',
      now: '2026-01-01T00:00:00.000Z',
      previous: undefined,
      repositories: { ...REPOS, fetchedAt: '2026-01-01T00:00:00.000Z' },
      contributions: CONTRIBUTIONS,
    });
    const snapshot = buildSnapshot({
      username: 'abhayhk2001',
      now: '2026-10-17T12:00:00.000Z',
      previous,
      repositories: undefined, // fetch failed
      contributions: CONTRIBUTIONS,
    });
    expect(snapshot.repositories.fetchedAt).toBe('2026-01-01T00:00:00.000Z');
    expect(snapshot.repositories.repositories).toHaveLength(1);
    expect(snapshot.contributions.fetchedAt).toBe('2026-10-17T00:00:00.000Z');
  });

  it('throws when everything failed and no previous snapshot exists', () => {
    expect(() =>
      buildSnapshot({
        username: 'abhayhk2001',
        now: '2026-10-17T12:00:00.000Z',
        previous: undefined,
        repositories: undefined,
        contributions: undefined,
      }),
    ).toThrow(/no repository section/);
  });

  it('rejects composed snapshots that fail schema validation', () => {
    const previous: GitHubSnapshot = {
      schemaVersion: 1,
      fetchedAt: '2026-01-01T00:00:00.000Z',
      username: 'abhayhk2001',
      repositories: { ...REPOS, repositories: [{ ...REPOS.repositories[0]!, stars: -5 }] },
      contributions: CONTRIBUTIONS,
    };
    expect(() =>
      buildSnapshot({
        username: 'abhayhk2001',
        now: '2026-10-17T12:00:00.000Z',
        previous,
        repositories: undefined,
        contributions: CONTRIBUTIONS,
      }),
    ).toThrow();
  });
});
