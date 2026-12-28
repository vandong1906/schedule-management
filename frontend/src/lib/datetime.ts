const pad = (n: number) => String(n).padStart(2, '0');

export function isoToLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function localInputToIso(local: string): string | null {
  return local ? new Date(local).toISOString() : null;
}

const HOUR = 3_600_000;

export function endOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
}

export function endWithinDay(start: Date, end: Date): Date {
  const midnight = endOfDay(start);
  if (end <= midnight) return end;
  const startsAtMidnight = start.getHours() === 0 && start.getMinutes() === 0;
  if (startsAtMidnight || +end - +start < 24 * HOUR) return midnight;
  const sameDay = new Date(start);
  sameDay.setHours(end.getHours(), end.getMinutes(), 0, 0);
  if (sameDay > start) return sameDay;
  return new Date(Math.min(+start + HOUR, +midnight));
}

export function moveToDay(start: Date, end: Date, day: Date): { start: Date; end: Date } {
  const onDay = (time: Date) =>
    new Date(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      time.getHours(),
      time.getMinutes(),
      time.getSeconds(),
    );
  return { start: onDay(start), end: end >= endOfDay(start) ? endOfDay(day) : onDay(end) };
}
