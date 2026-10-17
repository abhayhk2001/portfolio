import { describe, expect, it } from 'vitest';
import { SanitizeError, sanitizeContributions, sanitizeRepo } from '../../src/lib/github/sanitize';

const VALID_REPO = {
  full_name: 'abhayhk2001/example',
  name: 'example',
  description: 'A fixture repository.',
  language: 'TypeScript',
  stargazers_count: 4,
  forks_count: 1,
  archived: false,
  html_url: 'https://github.com/abhayhk2001/example',
  private: false,
};

describe('sanitizeRepo', () => {
  it('reduces a valid response to the public allowlist', () => {
    expect(sanitizeRepo(VALID_REPO, 'abhayhk2001/example')).toEqual({
      fullName: 'abhayhk2001/example',
      name: 'example',
      description: 'A fixture repository.',
      language: 'TypeScript',
      stars: 4,
      forks: 1,
      archived: false,
      htmlUrl: 'https://github.com/abhayhk2001/example',
    });
  });

  it('treats null language as unavailable without inventing one', () => {
    const result = sanitizeRepo({ ...VALID_REPO, language: null }, 'abhayhk2001/example');
    expect(result.language).toBeNull();
  });

  it('drops extra fields', () => {
    const result = sanitizeRepo(
      { ...VALID_REPO, owner: { login: 'abhayhk2001' }, permissions: { admin: true }, topics: ['a'] },
      'abhayhk2001/example',
    );
    expect('owner' in result).toBe(false);
    expect('permissions' in result).toBe(false);
    expect('topics' in result).toBe(false);
  });

  it('rejects private repositories', () => {
    expect(() => sanitizeRepo({ ...VALID_REPO, private: true }, 'abhayhk2001/example')).toThrow(
      SanitizeError,
    );
  });

  it('rejects a full-name mismatch', () => {
    expect(() => sanitizeRepo(VALID_REPO, 'other-user/example')).toThrow(/expected repository/);
  });

  it('rejects missing counters', () => {
    const { stargazers_count: _dropped, ...withoutStars } = VALID_REPO;
    expect(() => sanitizeRepo(withoutStars, 'abhayhk2001/example')).toThrow(/stargazers_count/);
  });

  it('rejects negative counters', () => {
    expect(() =>
      sanitizeRepo({ ...VALID_REPO, stargazers_count: -1 }, 'abhayhk2001/example'),
    ).toThrow(/nonnegative/);
  });

  it('rejects non-github html_url values', () => {
    expect(() =>
      sanitizeRepo({ ...VALID_REPO, html_url: 'https://evil.example.com/x' }, 'abhayhk2001/example'),
    ).toThrow(/html_url/);
  });
});

function graphqlResponse(overrides: {
  days?: { date: string; contributionCount: number }[];
  total?: number;
  login?: string;
  errors?: unknown;
}): unknown {
  const days = overrides.days ?? [
    { date: '2025-10-12', contributionCount: 3 },
    { date: '2025-10-13', contributionCount: 0 },
  ];
  return {
    data: {
      user: {
        login: overrides.login ?? 'abhayhk2001',
        contributionsCollection: {
          contributionCalendar: {
            totalContributions: overrides.total ?? 3,
            weeks: [
              { contributionDays: days.slice(0, 1) },
              { contributionDays: days.slice(1) },
            ],
          },
        },
      },
    },
    ...(overrides.errors !== undefined ? { errors: overrides.errors } : {}),
  };
}

describe('sanitizeContributions', () => {
  it('reduces a valid GraphQL response to daily records with levels', () => {
    const result = sanitizeContributions(graphqlResponse({}), 'abhayhk2001');
    expect(result.total).toBe(3);
    expect(result.days).toEqual([
      { date: '2025-10-12', count: 3, level: 1 },
      { date: '2025-10-13', count: 0, level: 0 },
    ]);
    expect(result.period).toEqual({ from: '2025-10-12', to: '2025-10-13' });
  });

  it('rejects GraphQL errors even under HTTP 200', () => {
    expect(() =>
      sanitizeContributions(graphqlResponse({ errors: [{ message: 'rate limited' }] }), 'abhayhk2001'),
    ).toThrow(/GraphQL returned errors/);
  });

  it('rejects a login mismatch', () => {
    expect(() => sanitizeContributions(graphqlResponse({ login: 'someone-else' }), 'abhayhk2001')).toThrow(
      /is for/,
    );
  });

  it('rejects negative counts', () => {
    expect(() =>
      sanitizeContributions(
        graphqlResponse({ days: [{ date: '2025-10-12', contributionCount: -2 }] }),
        'abhayhk2001',
      ),
    ).toThrow(/invalid contribution count/);
  });

  it('rejects a total that does not match the day sum', () => {
    expect(() => sanitizeContributions(graphqlResponse({ total: 99 }), 'abhayhk2001')).toThrow(
      /does not match/,
    );
  });

  it('rejects empty calendars', () => {
    expect(() => sanitizeContributions(graphqlResponse({ days: [], total: 0 }), 'abhayhk2001')).toThrow();
  });
});
