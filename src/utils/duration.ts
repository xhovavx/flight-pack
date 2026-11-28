/** Parses "5h 30m", "5h", "45m", "5:30" or a bare number of hours ("5.5") into minutes. Returns null if unparseable. */
export function parseDurationMinutes(input: string): number | null {
  const text = input.toLowerCase().replace(/flight/g, '').trim();
  if (!text) return null;

  const hm = text.match(/^(?:(\d+(?:\.\d+)?)\s*h(?:rs?|ours?)?)?\s*(?:(\d+)\s*m(?:in(?:s|utes)?)?)?$/);
  if (hm && (hm[1] || hm[2])) return Math.round(parseFloat(hm[1] ?? '0') * 60 + parseInt(hm[2] ?? '0', 10));

  const colon = text.match(/^(\d+):(\d{1,2})$/);
  if (colon) return parseInt(colon[1], 10) * 60 + parseInt(colon[2], 10);

  if (/^\d+(\.\d+)?$/.test(text)) return Math.round(parseFloat(text) * 60);
  return null;
}

/** Rounds a flight length to the nearest half hour (5h30 → 5.5, 8h25 → 8.5), clamped to 1–12h. */
export function minutesToWindowHours(minutes: number): number {
  return Math.min(12, Math.max(1, Math.round(minutes / 30) / 2));
}

/** Formats a window in hours: 2 → "2h", 2.5 → "2.5h". */
export function formatHours(hours: number): string {
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)}h`;
}

/** Formats minutes as "5h 30m flight". */
export function formatFlightLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const body = h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
  return `${body} flight`;
}

/** Minutes from a trip's duration label (falls back to 0 when unparseable). */
export function flightMinutesFromLabel(label: string): number {
  return parseDurationMinutes(label) ?? 0;
}

/** Formats a remaining-minutes value as "3h 15m" / "24 min". */
export function formatRemaining(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}
