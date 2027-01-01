import { addDays, weekDays, weekStart } from './dates';
import type { ActivityType, AppData, Category, DateKey } from './types';

export const RECOVERY_ONLY: ActivityType[] = ['Mobility', 'Stretching', 'Flexibility'];
/** Yoga and Other are the user's call; the rest are fixed by the rules. */
export const canChooseCategory = (t: ActivityType) => t === 'Yoga' || t === 'Other';
export const defaultCategory = (t: ActivityType): Category => (RECOVERY_ONLY.includes(t) || t === 'Yoga' ? 'recovery' : 'training');
export const categoryFor = (t: ActivityType, chosen: Category): Category => (canChooseCategory(t) ? chosen : defaultCategory(t));

export type DayType = 'training' | 'active' | 'sick' | 'complete' | 'open';
export const DAY_LABEL: Record<DayType, string> = { training: 'Trainingstag', active: 'Aktiver Restday', sick: 'Krank', complete: 'Kompletter Restday', open: 'Nichts eingetragen' };

/** Days before this were never tracked and are not counted as rest days. */
export const trackingStart = (d: AppData): DateKey =>
  [d.startDate, ...d.sessions.map((s) => s.date), ...d.restMarks, ...(d.sickDays ?? [])].reduce((a, b) => (b < a ? b : a));

export function classifier(d: AppData, today: DateKey) {
  const training = new Set<DateKey>(), active = new Set<DateKey>();
  for (const s of d.sessions) (s.category === 'training' ? training : active).add(s.date);
  const recoveryHabits = new Set(d.habits.filter((h) => h.countsAsRecovery).map((h) => h.id));
  for (const r of d.records) if (r.value > 0 && recoveryHabits.has(r.habitId)) active.add(r.date);
  const marks = new Set(d.restMarks), sick = new Set(d.sickDays), start = trackingStart(d);
  return (date: DateKey): DayType => {
    if (training.has(date)) return 'training';
    // an explicit sick mark outranks recovery and rest, and is neither of the two
    if (sick.has(date) && date <= today) return 'sick';
    if (active.has(date)) return 'active';
    if (date > today) return 'open';
    if (marks.has(date)) return 'complete';
    return date < today && date >= start ? 'complete' : 'open';
  };
}

export type DayMark = DayType | 'both';
/** Like the day type, but also shows when training and recovery happened on the same day. */
export function dayMarker(d: AppData, today: DateKey) {
  const type = classifier(d, today);
  // the same data without training sessions tells us whether there was recovery too
  const recovery = classifier({ ...d, sessions: d.sessions.filter((s) => s.category === 'recovery') }, today);
  return (date: DateKey): DayMark => {
    const t = type(date);
    return t === 'training' && recovery(date) === 'active' ? 'both' : t;
  };
}
export const MARK_LABEL: Record<DayMark, string> = { ...DAY_LABEL, both: 'Training und Mobility' };

export function restStatus(d: AppData, today: DateKey) {
  const type = classifier(d, today);
  let before = 0;
  for (let k = addDays(today, -1); type(k) === 'complete'; k = addDays(k, -1)) before++;
  const t = type(today);
  // being ill ends the run of rest days and never triggers the reminder
  const moved = t === 'training' || t === 'active' || t === 'sick';
  return {
    consecutive: moved ? 0 : before + (t === 'complete' ? 1 : 0),
    before,
    remind: !moved && before >= 2,
  };
}

/** Sick and rest day marks exclude each other. */
export function setDayMark(d: AppData, date: DateKey, mark: 'sick' | 'rest' | null): AppData {
  const without = (list: DateKey[]) => list.filter((k) => k !== date);
  return {
    ...d,
    sickDays: [...without(d.sickDays ?? []), ...(mark === 'sick' ? [date] : [])],
    restMarks: [...without(d.restMarks), ...(mark === 'rest' ? [date] : [])],
  };
}

export const targetForWeek = (d: AppData, day: DateKey) => {
  const ws = weekStart(day);
  const sorted = [...d.weeklyTargets].sort((a, b) => a.from.localeCompare(b.from));
  return (sorted.filter((t) => t.from <= ws).pop() ?? sorted[0]).value;
};

export function weekSummary(d: AppData, anyDay: DateKey, today: DateKey) {
  const type = classifier(d, today);
  const days = weekDays(anyDay).map((date) => ({ date, type: type(date) }));
  const count = (t: DayType) => days.filter((x) => x.type === t).length;
  const target = targetForWeek(d, anyDay);
  const done = count('training');
  return { days, target, done, remaining: Math.max(0, target - done), active: count('active'), sick: count('sick'), complete: count('complete') };
}
