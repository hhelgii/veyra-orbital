import type { MissionLaunchDate } from '@veyra/shared';

/** Every mission is a seven-day stay; the return is a week after launch. */
export const MISSION_LENGTH_DAYS = 7;

/** Presentation notes for each launch window. Dates come from @veyra/shared. */
export const WINDOW_NOTES: Record<MissionLaunchDate, string> = {
  '2031-04-12': 'Inaugural flight',
  '2031-06-21': 'Midsummer solstice',
  '2031-09-14': 'Early autumn',
  '2031-11-08': 'Final window of the season',
};

/** "2031-04-12" → "2031-04-19": the return date, in UTC calendar days. */
export function returnDateOf(launchDate: string): string {
  const date = new Date(`${launchDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + MISSION_LENGTH_DAYS);
  return date.toISOString().slice(0, 10);
}
