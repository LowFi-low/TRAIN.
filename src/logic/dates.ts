import type { DateKey } from './types';
const pad = (n: number) => String(n).padStart(2, '0');
export const toKey = (d: Date): DateKey => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Noon local time, so daylight saving changes can never move the date. */
export const fromKey = (k: DateKey) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k: DateKey, n: number) => { const d = fromKey(k); d.setDate(d.getDate() + n); return toKey(d); };
export const weekStart = (k: DateKey) => addDays(k, -((fromKey(k).getDay() + 6) % 7));
export const weekDays = (k: DateKey) => { const s = weekStart(k); return Array.from({ length: 7 }, (_, i) => addDays(s, i)); };
export const isDateKey = (k: unknown): k is DateKey => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k) && toKey(fromKey(k)) === k;
export const fmt = (k: DateKey, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => fromKey(k).toLocaleDateString('de-DE', o);
export const fmtLong = (k: DateKey) => fmt(k, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
