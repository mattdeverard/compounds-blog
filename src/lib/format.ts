const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
  year: 'numeric',
});

export function formatPostDate(date: Date): string {
  return DATE_FORMATTER.format(date);
}
