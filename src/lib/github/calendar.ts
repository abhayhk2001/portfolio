/**
 * Contribution calendar geometry: pure builders from the sanitized daily
 * records to renderable week columns and month labels. Week columns run
 * Sunday–Saturday, matching GitHub's graph; leading/trailing partial
 * weeks and leap dates are handled by real calendar math.
 */
import type { ContributionDay, ContributionLevel } from './snapshot-schema';

export interface CalendarCell {
  date: string;
  count: number;
  level: ContributionLevel;
}

/** One week column: exactly 7 slots (Sun..Sat), null where outside the period. */
export type CalendarWeek = (CalendarCell | null)[];

export interface CalendarMonthLabel {
  /** Text label, e.g. "Mar". */
  label: string;
  /** 0-based week-column index where the label starts. */
  column: number;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Parse YYYY-MM-DD as UTC to avoid timezone drift. */
export function parseDateUtc(value: string): Date {
  const [year, month, day] = value.split('-');
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
}

/** 0 = Sunday … 6 = Saturday, UTC. */
export function weekdayOf(value: string): number {
  return parseDateUtc(value).getUTCDay();
}

export function buildCalendarWeeks(days: ContributionDay[]): CalendarWeek[] {
  const byDate = new Map(days.map((day) => [day.date, day]));
  if (days.length === 0) return [];

  const from = parseDateUtc(days[0]?.date ?? '');
  const to = parseDateUtc(days[days.length - 1]?.date ?? '');

  const weeks: CalendarWeek[] = [];
  let cursor = new Date(from);
  cursor.setUTCDate(cursor.getUTCDate() - cursor.getUTCDay()); // back to Sunday

  while (cursor.getTime() <= to.getTime()) {
    const column: CalendarWeek = [];
    for (let slot = 0; slot < 7; slot += 1) {
      const current = new Date(cursor);
      current.setUTCDate(current.getUTCDate() + slot);
      if (current.getTime() < from.getTime() || current.getTime() > to.getTime()) {
        column.push(null);
        continue;
      }
      const date = current.toISOString().slice(0, 10);
      const day = byDate.get(date);
      if (day === undefined) {
        throw new Error(`contribution day ${date} is inside the period but missing from the snapshot`);
      }
      // The snapshot schema bounds level to 0–4; zod infers plain `number`.
      column.push({ date: day.date, count: day.count, level: day.level as ContributionLevel });
    }
    weeks.push(column);
    cursor.setUTCDate(cursor.getUTCDate() + 7);
  }
  return weeks;
}

/** Month labels at week columns where the month of the week's start changes. */
export function buildMonthLabels(weeks: CalendarWeek[]): CalendarMonthLabel[] {
  const labels: CalendarMonthLabel[] = [];
  let previousMonth = -1;
  weeks.forEach((week, column) => {
    const firstCell = week.find((cell) => cell !== null) ?? week[0];
    const reference = firstCell ?? week[week.length - 1];
    if (reference === null || reference === undefined) return;
    const month = parseDateUtc(reference.date).getUTCMonth();
    if (month !== previousMonth) {
      labels.push({ label: MONTH_NAMES[month] ?? '', column });
      previousMonth = month;
    }
  });
  return labels;
}
