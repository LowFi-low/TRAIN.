import { addDays, weekDays, weekStart } from './dates';
import type { AppData, DateKey, Habit, HabitVersion, Mapping, Session, SourceKey } from './types';
import { round2 } from './util';

export function versionAt(h: Habit, date: DateKey): HabitVersion {
  let v = h.versions[0];
  for (const x of h.versions) if (x.from <= date) v = x;
  return v;
}
/** For weekly habits the settings in force at the end of that week apply to the whole week. */
export function versionFor(h: Habit, date: DateKey): HabitVersion {
  const end = versionAt(h, addDays(weekStart(date), 6));
  return end.frequency === 'weekly' ? end : versionAt(h, date);
}
export function withVersion(h: Habit, v: HabitVersion): Habit {
  return { ...h, versions: [...h.versions.filter((x) => x.from < v.from), v] };
}
export function mappingAt(d: AppData, date: DateKey): Mapping {
  let m = d.mappings[0]?.map ?? {};
  for (const x of d.mappings) if (x.from <= date) m = x.map;
  return m;
}

/** Automatic amount for a day. Derived from the log every time, so it can never be counted twice or go stale. */
export function autoValue(d: AppData, h: Habit, date: DateKey): number {
  const map = mappingAt(d, date);
  const { measure } = versionFor(h, date);
  const mapped = (k: SourceKey) => map[k] === h.id;
  const sessions = d.sessions.filter((s: Session) => s.date === date && mapped(s.type));
  let total = 0;
  if (measure === 'sessions') total = sessions.length;
  else if (measure === 'minutes') total = sessions.reduce((a, s) => a + (s.duration ?? 0), 0);
  else total = sessions.reduce((a, s) => a + (s.distance ?? 0), 0);
  if (mapped('Bodyweight') && d.measurements.some((m) => m.date === date)) total += 1;
  return round2(total);
}
export const manualValue = (d: AppData, habitId: string, date: DateKey) =>
  d.records.find((r) => r.habitId === habitId && r.date === date)?.value ?? 0;

export function progress(d: AppData, h: Habit, date: DateKey) {
  const v = versionFor(h, date);
  const days = v.frequency === 'weekly' ? weekDays(date) : [date];
  let auto = 0, manual = 0;
  for (const day of days) { auto += autoValue(d, h, day); manual += manualValue(d, h.id, day); }
  auto = round2(auto); manual = round2(manual);
  const value = Math.max(0, round2(auto + manual));
  const target = v.kind === 'check' ? (v.frequency === 'weekly' ? v.target : 1) : v.target;
  return { v, value, auto, manual, target, done: value >= target, ratio: Math.min(1, value / target) };
}

/** Set the total shown for the period. The difference is booked on `date`. */
export function setTotal(d: AppData, h: Habit, date: DateKey, total: number): AppData {
  const p = progress(d, h, date);
  const own = manualValue(d, h.id, date);
  // never let the stored sum drop below "zero total", otherwise later taps would seem to do nothing
  const sum = Math.max(-p.auto, total - p.auto);
  return putRecord(d, h.id, date, round2(own + sum - p.manual));
}
export function putRecord(d: AppData, habitId: string, date: DateKey, value: number): AppData {
  const rest = d.records.filter((r) => !(r.habitId === habitId && r.date === date));
  return { ...d, records: value === 0 ? rest : [...rest, { habitId, date, value }] };
}
export function resetManual(d: AppData, h: Habit, date: DateKey): AppData {
  const days = new Set(versionFor(h, date).frequency === 'weekly' ? weekDays(date) : [date]);
  return { ...d, records: d.records.filter((r) => !(r.habitId === h.id && days.has(r.date))) };
}

/** Was the habit being tracked in the period containing `date`? */
export function appliesOn(d: AppData, h: Habit, date: DateKey) {
  const v = versionFor(h, date);
  const days = v.frequency === 'weekly' ? weekDays(date) : [date];
  if (d.records.some((r) => r.habitId === h.id && days.includes(r.date))) return true;
  return v.active && days[days.length - 1] >= h.createdAt;
}
export const isActive = (h: Habit) => h.versions[h.versions.length - 1].active;

export function quickStep(target: number, unit: string) {
  const u = unit.toLowerCase();
  if (/^(l|liter|liters|litre|litres)$/.test(u)) return 0.25;
  if (/^(h|std|stunde|stunden|hour|hours)$/.test(u)) return 0.5;
  if (target <= 10) return 1;
  const raw = target / 6, p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).reduce((a, b) => (Math.abs(b - raw) < Math.abs(a - raw) ? b : a));
}
