const pad = (n: number) => String(n).padStart(2, '0');

/** ISO UTC string → `datetime-local` value in the browser's local time ('' when empty). */
export function isoToLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** `datetime-local` value (local time) → ISO UTC string, or null when empty. */
export function localInputToIso(local: string): string | null {
  return local ? new Date(local).toISOString() : null;
}

const HOUR = 3_600_000;

/** Midnight at the end of `date`'s day (local time). */
export function endOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
}

/** One task, one day: `end`, moved back if needed so the task ends on the day it starts. */
export function endWithinDay(start: Date, end: Date): Date {
  const midnight = endOfDay(start);
  if (end <= midnight) return end;
  // A full day, or a task of under 24 hours that runs past midnight.
  const startsAtMidnight = start.getHours() === 0 && start.getMinutes() === 0;
  if (startsAtMidnight || +end - +start < 24 * HOUR) return midnight;
  const sameDay = new Date(start);
  sameDay.setHours(end.getHours(), end.getMinutes(), 0, 0);
  if (sameDay > start) return sameDay;
  return new Date(Math.min(+start + HOUR, +midnight));
}
