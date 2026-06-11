import { format, formatDistanceToNowStrict, parseISO, differenceInMinutes } from 'date-fns';

export function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  try { return format(parseISO(iso), 'd MMM yyyy, HH:mm'); }
  catch { return iso; }
}

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  try { return format(parseISO(iso), 'd MMM yyyy'); }
  catch { return iso; }
}

export function fmtRelative(iso: string | null | undefined): string {
  if (!iso) return '—';
  try { return formatDistanceToNowStrict(parseISO(iso), { addSuffix: true }); }
  catch { return iso; }
}

export function fmtMinutes(min: number): string {
  if (!Number.isFinite(min)) return '—';
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h < 24) return m ? `${h}h ${m}m` : `${h}h`;
  const d = Math.floor(h / 24);
  return `${d}d ${h % 24}h`;
}

export function fmtNumber(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return new Intl.NumberFormat().format(n);
}

export function fmtPercent(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return `${n.toFixed(digits)}%`;
}

/** Minutes from "now" to the given ISO. Negative = in the past. */
export function minutesUntil(iso: string | null | undefined): number | null {
  if (!iso) return null;
  try { return differenceInMinutes(parseISO(iso), new Date()); }
  catch { return null; }
}
