import { addDays, fromKey } from './dates';
import type { AppData, DateKey, Task } from './types';

export const occursOn = (t: Task, date: DateKey) =>
  date >= t.date && (!t.until || date <= t.until) &&
  (t.repeat === 'none' ? date === t.date : t.repeat === 'daily' ? true : fromKey(date).getDay() === fromKey(t.date).getDay());

export const tasksOn = (d: AppData, date: DateKey) =>
  (d.tasks ?? []).filter((t) => occursOn(t, date)).sort((a, b) => a.time.localeCompare(b.time) || a.title.localeCompare(b.title));

export const toggleDone = (d: AppData, id: string, date: DateKey): AppData => ({
  ...d,
  tasks: (d.tasks ?? []).map((t) => t.id !== id ? t : { ...t, done: t.done.includes(date) ? t.done.filter((x) => x !== date) : [...t.done, date] }),
});

/** Remove from `date` on. A repeating task keeps its earlier days, so the past stays as it was. */
export function removeFrom(d: AppData, id: string, date: DateKey): AppData {
  return {
    ...d,
    tasks: (d.tasks ?? []).flatMap((t) => t.id !== id ? [t]
      : t.repeat === 'none' || date <= t.date ? []
      : [{ ...t, until: addDays(date, -1), done: t.done.filter((x) => x < date) }]),
  };
}

/** Save an edit made while looking at `date`. Earlier days of a series keep the old version. */
export function saveTask(d: AppData, next: Task, date: DateKey, newId: () => string): AppData {
  const old = (d.tasks ?? []).find((t) => t.id === next.id);
  if (!old) return { ...d, tasks: [...(d.tasks ?? []), next] };
  if (old.repeat === 'none' || date <= old.date)
    return { ...d, tasks: d.tasks!.map((t) => (t.id === next.id ? { ...next, done: old.done, until: old.until } : t)) };
  const kept = removeFrom(d, old.id, date);
  const copy = { ...next, id: newId(), until: old.until, done: old.done.filter((x) => x >= date) };
  return { ...kept, tasks: [...kept.tasks!, copy] };
}
