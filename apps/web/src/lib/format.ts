const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

/** 450000 → "$450,000" */
export function formatUsd(amount: number): string {
  return usdFormatter.format(amount);
}

// en-US month abbreviations are always three letters ("Sep", not en-GB "Sept"),
// which keeps dates aligned in monospace columns.
const launchDateFormatter = new Intl.DateTimeFormat('en-US', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/**
 * "2031-09-14" → "14 Sep 2031" (day-month-year). Parsed and formatted in UTC
 * so the calendar date never shifts with the visitor's time zone.
 */
export function formatLaunchDate(isoDate: string): string {
  const parts = launchDateFormatter.formatToParts(new Date(`${isoDate}T00:00:00Z`));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value ?? '';
  return `${part('day')} ${part('month')} ${part('year')}`;
}
