import type { AppData, Session, SetEntry } from './types';
import { num } from './util';

const newestFirst = (a: Session, b: Session) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
export const sortedSessions = (d: AppData) => [...d.sessions].sort(newestFirst);

/** All past performances of one exercise, newest first. */
export function exerciseHistory(d: AppData, exerciseId: string) {
  return sortedSessions(d).flatMap((s) => {
    const sets = (s.exercises ?? []).filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets);
    return sets.length ? [{ session: s, sets }] : [];
  });
}
/** The most recent performance before the session being edited. */
export const previousPerformance = (d: AppData, exerciseId: string, date: string, createdAt: number, ownId: string) =>
  exerciseHistory(d, exerciseId).find(({ session: s }) => s.id !== ownId && (s.date < date || (s.date === date && s.createdAt < createdAt)));

export const setText = (s: SetEntry) => (s.weight ? `${s.reps} × ${num(s.weight)} kg` : `${s.reps} Wdh.`);
export const usage = (d: AppData, exerciseId: string) => d.sessions.filter((s) => s.exercises?.some((e) => e.exerciseId === exerciseId)).length;
