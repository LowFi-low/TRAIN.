import { isDateKey } from './dates';
import { ACTIVITY_TYPES, type AppData } from './types';

type Check = (x: any) => boolean;
const str: Check = (x) => typeof x === 'string';
const id: Check = (x) => typeof x === 'string' && x.length > 0;
const num: Check = (x) => typeof x === 'number' && Number.isFinite(x);
const pos: Check = (x) => num(x) && x > 0;
const nonNeg: Check = (x) => num(x) && x >= 0;
const opt = (c: Check): Check => (x) => x === undefined || c(x);
const oneOf = (...v: unknown[]): Check => (x) => v.includes(x);
const arr = (c: Check, min = 0): Check => (x) => Array.isArray(x) && x.length >= min && x.every(c);
const obj = (shape: Record<string, Check>): Check => (x) =>
  !!x && typeof x === 'object' && !Array.isArray(x) && Object.entries(shape).every(([k, c]) => c(x[k]));

const set = obj({ id, reps: pos, weight: nonNeg });
const shapes: Record<string, Check> = {
  startDate: isDateKey,
  sessions: arr(obj({
    id, date: isDateKey, type: oneOf(...ACTIVITY_TYPES), category: oneOf('training', 'recovery'), createdAt: num,
    name: opt(str), duration: opt(nonNeg), distance: opt(nonNeg), intensity: opt(oneOf('Low', 'Medium', 'High')), notes: opt(str),
    exercises: opt(arr(obj({ id, exerciseId: id, sets: arr(set) }))),
  })),
  exercises: arr(obj({ id, name: id })),
  habits: arr(obj({
    id, name: id, description: str, category: str, createdAt: isDateKey, countsAsRecovery: oneOf(true, false),
    versions: arr(obj({ from: isDateKey, frequency: oneOf('daily', 'weekly'), kind: oneOf('number', 'check'), target: pos, unit: str, active: oneOf(true, false), measure: oneOf('sessions', 'minutes', 'km') }), 1),
  })),
  tasks: opt(arr(obj({ id, title: id, icon: str, time: (v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v), duration: opt(pos), date: isDateKey, until: opt(isDateKey), repeat: oneOf('none', 'daily', 'weekly'), done: arr(isDateKey) }))),
  records: arr(obj({ habitId: id, date: isDateKey, value: num })),
  restMarks: arr(isDateKey),
  sickDays: opt(arr(isDateKey)),
  diary: opt(arr(obj({ date: isDateKey, text: str }))),
  measurements: arr(obj({ id, date: isDateKey, kg: pos })),
  mappings: arr(obj({ from: isDateKey, map: (m) => !!m && typeof m === 'object' && Object.values(m).every(str) }), 1),
  weeklyTargets: arr(obj({ from: isDateKey, value: (v) => Number.isInteger(v) && v >= 1 && v <= 7 }), 1),
  startWeight: pos, targetWeight: pos, lastExport: opt(isDateKey),
};

export function validate(x: unknown): { ok: true; data: AppData } | { ok: false; error: string } {
  if (!x || typeof x !== 'object') return { ok: false, error: 'Das ist kein HABIT.-Backup.' };
  const o = x as any;
  if (o.version !== 1) return { ok: false, error: 'Diese Datei ist kein HABIT.-Backup oder stammt aus einer neueren Version.' };
  for (const [key, check] of Object.entries(shapes))
    if (!check(o[key])) return { ok: false, error: `Das Backup ist beschädigt: „${key}“ fehlt oder ist ungültig.` };
  const exercises = new Set(o.exercises.map((e: any) => e.id));
  if (o.sessions.some((s: any) => s.exercises?.some((e: any) => !exercises.has(e.exerciseId))))
    return { ok: false, error: 'Das Backup ist beschädigt: Ein Workout verweist auf eine fehlende Übung.' };
  for (const key of ['sessions', 'exercises', 'habits', 'measurements'])
    if (new Set(o[key].map((i: any) => i.id)).size !== o[key].length) return { ok: false, error: `Das Backup ist beschädigt: doppelte Einträge in „${key}“.` };
  return { ok: true, data: o as AppData };
}
export function parseBackup(text: string) {
  try { return validate(JSON.parse(text)); } catch { return { ok: false as const, error: 'Die Datei ist kein gültiges JSON.' }; }
}
