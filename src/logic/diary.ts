import type { AppData, DateKey } from './types';

export const entryFor = (d: AppData, date: DateKey) => (d.diary ?? []).find((e) => e.date === date)?.text ?? '';

/** One entry per day; an emptied entry is removed. */
export function setEntry(d: AppData, date: DateKey, text: string): AppData {
  const rest = (d.diary ?? []).filter((e) => e.date !== date);
  return { ...d, diary: text.trim() ? [...rest, { date, text }] : rest };
}
/** Adds a dictated sentence without gluing it to the previous one. */
export const appendSpoken = (text: string, spoken: string) => {
  const s = spoken.trim();
  return !s ? text : !text ? s : /\s$/.test(text) ? text + s : `${text} ${s}`;
};
