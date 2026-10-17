import { describe, expect, it } from 'vitest';
import {
  githubSnapshotSchema,
  levelForCount,
  type GitHubSnapshot,
} from '../../src/lib/github/snapshot-schema';

const VALID_SNAPSHOT: GitHubSnapshot = {
  schemaVersion: 1,
  fetchedAt: '2026-10-17T00:00:00.000Z',
  username: 'abhayhk2001',
  repositories: {
    fetchedAt: '2026-10-17T00:00:00.000Z',
    repositories: [
      {
        fullName: 'abhayhk2001/example',
        name: 'example',
        description: 'A fixture repository.',
        language: 'TypeScript',
        stars: 3,
        forks: 0,
        archived: false,
        htmlUrl: 'https://github.com/abhayhk2001/example',
      },
    ],
  },
  contributions: {
    fetchedAt: '2026-10-17T00:00:00.000Z',
    period: { from: '2025-10-12', to: '2025-10-18' },
    total: 42,
    days: [
      { date: '2025-10-12', count: 1, level: 1 },
      { date: '2025-10-13', count: 0, level: 0 },
      { date: '2025-10-14', count: 11, level: 2 },
      { date: '2025-10-15', count: 30, level: 4 },
      { date: '2025-10-16', count: 0, level: 0 },
      { date: '2025-10-17', count: 0, level: 0 },
      { date: '2025-10-18', count: 0, level: 0 },
    ],
  },
};

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

describe('levelForCount', () => {
  it('maps GitHub-like activity bands', () => {
    expect(levelForCount(0)).toBe(0);
    expect(levelForCount(1)).toBe(1);
    expect(levelForCount(9)).toBe(1);
    expect(levelForCount(10)).toBe(2);
    expect(levelForCount(19)).toBe(2);
    expect(levelForCount(20)).toBe(3);
    expect(levelForCount(29)).toBe(3);
    expect(levelForCount(30)).toBe(4);
  });
});

describe('githubSnapshotSchema', () => {
  it('accepts a valid snapshot', () => {
    expect(githubSnapshotSchema.safeParse(VALID_SNAPSHOT).success).toBe(true);
  });

  it('rejects a wrong schemaVersion', () => {
    const snapshot = clone(VALID_SNAPSHOT);
    snapshot.schemaVersion = 2 as 1;
    expect(githubSnapshotSchema.safeParse(snapshot).success).toBe(false);
  });

  it('rejects negative star counts', () => {
    const snapshot = clone(VALID_SNAPSHOT);
    snapshot.repositories.repositories[0]!.stars = -1;
    expect(githubSnapshotSchema.safeParse(snapshot).success).toBe(false);
  });

  it('rejects negative daily counts', () => {
    const snapshot = clone(VALID_SNAPSHOT);
    snapshot.contributions.days[0]!.count = -1;
    expect(githubSnapshotSchema.safeParse(snapshot).success).toBe(false);
  });

  it('rejects a level that does not match the count', () => {
    const snapshot = clone(VALID_SNAPSHOT);
    snapshot.contributions.days[1]!.level = 4;
    expect(githubSnapshotSchema.safeParse(snapshot).success).toBe(false);
  });

  it('rejects a total that does not match the day sum', () => {
    const snapshot = clone(VALID_SNAPSHOT);
    snapshot.contributions.total = 1;
    expect(githubSnapshotSchema.safeParse(snapshot).success).toBe(false);
  });

  it('rejects non-increasing day ordering', () => {
    const snapshot = clone(VALID_SNAPSHOT);
    [snapshot.contributions.days[0], snapshot.contributions.days[1]] = [
      snapshot.contributions.days[1]!,
      snapshot.contributions.days[0]!,
    ];
    expect(githubSnapshotSchema.safeParse(snapshot).success).toBe(false);
  });

  it('rejects impossible calendar dates', () => {
    const snapshot = clone(VALID_SNAPSHOT);
    snapshot.contributions.days[0]!.date = '2025-02-30';
    expect(githubSnapshotSchema.safeParse(snapshot).success).toBe(false);
  });

  it('rejects a period that does not match the first and last days', () => {
    const snapshot = clone(VALID_SNAPSHOT);
    snapshot.contributions.period.from = '2025-10-11';
    expect(githubSnapshotSchema.safeParse(snapshot).success).toBe(false);
  });

  it('rejects a missing contributions section', () => {
    const snapshot = clone(VALID_SNAPSHOT) as Record<string, unknown>;
    delete snapshot.contributions;
    expect(githubSnapshotSchema.safeParse(snapshot).success).toBe(false);
  });
});
