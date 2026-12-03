const formatDate = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  timeZone: 'UTC',
}).format;

export function formatExperiencePeriod(startDate: Date, endDate?: Date): string {
  return `${formatDate(startDate)} – ${endDate === undefined ? 'present' : formatDate(endDate)}`;
}
