/**
 * Sanitized GitHub snapshot contract (schemaVersion 1).
 *
 * Only approved public fields are allowed; everything else is stripped at
 * fetch time. The snapshot is a build input for content mode — it is never
 * written by the build, only by the explicit `npm run github:sync` command.
 */
import { z } from 'zod';

export const CONTRIBUTION_LEVELS = [0, 1, 2, 3, 4] as const;
export type ContributionLevel = (typeof CONTRIBUTION_LEVELS)[number];

/**
 * GitHub-like activity level bands. These are a presentation mapping
 * assumption: the raw daily counts are preserved in the snapshot and in the daily data table.
 */
export function levelForCount(count: number): ContributionLevel {
  if (count <= 0) return 0;
  if (count < 10) return 1;
  if (count < 20) return 2;
  if (count < 30) return 3;
  return 4;
}

const isoDateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'expected YYYY-MM-DD')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, 'not a real calendar date');

export const repoSnapshotSchema = z.object({
  fullName: z.string().regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/),
  name: z.string().min(1),
  description: z.string().max(500).optional(),
  /** null means GitHub reports no language; never substitute one. */
  language: z.string().max(50).nullable(),
  stars: z.number().int().nonnegative(),
  forks: z.number().int().nonnegative(),
  archived: z.boolean(),
  htmlUrl: z.url(),
});
export type RepoSnapshot = z.infer<typeof repoSnapshotSchema>;

export const contributionDaySchema = z.object({
  date: isoDateString,
  count: z.number().int().nonnegative(),
  level: z.number().int().min(0).max(4),
});
export type ContributionDay = z.infer<typeof contributionDaySchema>;

export const contributionsSnapshotSchema = z
  .object({
    fetchedAt: z.iso.datetime(),
    period: z.object({ from: isoDateString, to: isoDateString }),
    total: z.number().int().nonnegative(),
    days: z.array(contributionDaySchema).min(1),
  })
  .superRefine((data, ctx) => {
    if (data.period.from > data.period.to) {
      ctx.addIssue({ code: 'custom', message: 'period.from must not be after period.to' });
    }
    let previous = '';
    let sum = 0;
    for (const day of data.days) {
      if (previous !== '' && day.date <= previous) {
        ctx.addIssue({ code: 'custom', message: `days must be strictly increasing (${day.date})` });
      }
      previous = day.date;
      sum += day.count;
      const expectedLevel = levelForCount(day.count);
      if (day.level !== expectedLevel) {
        ctx.addIssue({
          code: 'custom',
          message: `day ${day.date}: level ${day.level} does not match count ${day.count} (expected ${expectedLevel})`,
        });
      }
    }
    if (sum !== data.total) {
      ctx.addIssue({ code: 'custom', message: `total ${data.total} does not equal day sum ${sum}` });
    }
    const first = data.days[0];
    const last = data.days[data.days.length - 1];
    if (first !== undefined && first.date !== data.period.from) {
      ctx.addIssue({ code: 'custom', message: 'period.from must equal the first day' });
    }
    if (last !== undefined && last.date !== data.period.to) {
      ctx.addIssue({ code: 'custom', message: 'period.to must equal the last day' });
    }
  });
export type ContributionsSnapshot = z.infer<typeof contributionsSnapshotSchema>;

export const githubSnapshotSchema = z.object({
  schemaVersion: z.literal(1),
  fetchedAt: z.iso.datetime(),
  /** GitHub identity the snapshot belongs to; must match the configured username. */
  username: z.string().min(1),
  repositories: z.object({
    fetchedAt: z.iso.datetime(),
    repositories: z.array(repoSnapshotSchema),
  }),
  contributions: contributionsSnapshotSchema,
});
export type GitHubSnapshot = z.infer<typeof githubSnapshotSchema>;

export function snapshotForUsername(
  snapshot: GitHubSnapshot | undefined,
  username: string,
): GitHubSnapshot | undefined {
  return snapshot?.username === username ? snapshot : undefined;
}
