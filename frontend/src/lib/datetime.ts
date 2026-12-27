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
