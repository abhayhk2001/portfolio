import { describe, expect, it } from 'vitest';
import {
  buildCalendarWeeks,
  buildMonthLabels,
  parseDateUtc,
  weekdayOf,
} from '../../src/lib/github/calendar';
import type { ContributionDay } from '../../src/lib/github/snapshot-schema';

function days(from: string, count: number): ContributionDay[] {
  const out: ContributionDay[] = [];
  const start = parseDateUtc(from);
  for (let index = 0; index < count; index += 1) {
    const current = new Date(start);
    current.setUTCDate(current.getUTCDate() + index);
    out.push({ date: current.toISOString().slice(0, 10), count: index % 5, level: index % 5 === 0 ? 0 : 1 });
  }
  return out;
}

describe('buildCalendarWeeks', () => {
  it('pads leading and trailing partial weeks (period starts mid-week)', () => {
    // 2025-10-13 is a Monday; the leading Sunday slot must be null.
    const weeks = buildCalendarWeeks(days('2025-10-13', 5));
    expect(weeks[0]).toHaveLength(7);
    expect(weeks[0]?.[0]).toBeNull();
    expect(weeks[0]?.[1]?.date).toBe('2025-10-13');
    expect(weeks[0]?.[5]?.date).toBe('2025-10-17');
    expect(weeks[0]?.[6]).toBeNull();
  });

  it('handles a full aligned week with no padding', () => {
    // 2025-10-12 is a Sunday.
    const weeks = buildCalendarWeeks(days('2025-10-12', 7));
    expect(weeks).toHaveLength(1);
    expect(weeks[0]?.every((cell) => cell !== null)).toBe(true);
  });

  it('handles leap dates (2024 is a leap year)', () => {
    const period = days('2024-02-25', 10); // crosses 2024-02-29
    const weeks = buildCalendarWeeks(period);
    const dates = weeks.flat().filter((cell) => cell !== null).map((cell) => cell.date);
    expect(dates).toContain('2024-02-29');
    expect(dates).toHaveLength(10);
  });

  it('throws when a date inside the period is missing from the snapshot', () => {
    const period = days('2025-10-12', 7).filter((day) => day.date !== '2025-10-14');
    expect(() => buildCalendarWeeks(period)).toThrow(/missing from the snapshot/);
  });
});

describe('buildMonthLabels', () => {
  it('labels month changes at the right columns', () => {
    const weeks = buildCalendarWeeks(days('2025-10-12', 60));
    const labels = buildMonthLabels(weeks);
    expect(labels[0]?.label).toBe('Oct');
    expect(labels[0]?.column).toBe(0);
    expect(labels[1]?.label).toBe('Nov');
  });
});

describe('date helpers', () => {
  it('parses dates as UTC (no timezone drift)', () => {
    expect(parseDateUtc('2025-10-13').toISOString().slice(0, 10)).toBe('2025-10-13');
  });

  it('computes Sunday-based weekdays', () => {
    expect(weekdayOf('2025-10-12')).toBe(0); // Sunday
    expect(weekdayOf('2025-10-13')).toBe(1); // Monday
    expect(weekdayOf('2025-10-18')).toBe(6); // Saturday
  });
});
