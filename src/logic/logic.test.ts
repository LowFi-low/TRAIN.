import { appendSpoken, entryFor, setEntry } from './diary';
import { occursOn, removeFrom, saveTask, tasksOn, toggleDone } from './plan';
import type { Task } from './types';
import { describe, expect, it } from 'vitest';
import { addDays, toKey, fromKey, weekStart } from './dates';
import { classifier, dayMarker, defaultCategory, restStatus, setDayMark, weekSummary } from './days';
import { defaultData } from './defaults';
import { progress, setTotal, withVersion, versionAt, putRecord } from './habits';
import { parseBackup } from './backup';
import { parseNum } from './util';
import type { ActivityType, AppData, Session } from './types';

const MON = '2026-03-02';
const day = (n: number) => addDays(MON, n);
const s = (n: number, type: ActivityType, extra: Partial<Session> = {}): Session =>
  ({ id: Math.random().toString(), date: day(n), type, category: defaultCategory(type), createdAt: n, ...extra });
const data = (sessions: Session[] = []): AppData => ({ ...defaultData(MON), sessions });
const habit = (d: AppData, id: string) => d.habits.find((h) => h.id === id)!;

describe('dates', () => {
  it('weeks start on Monday, including over new year and DST', () => {
    expect(weekStart('2027-01-01')).toBe('2026-12-28');
    expect(weekStart('2026-03-29')).toBe('2026-03-23');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26');
    expect(toKey(fromKey('2028-02-29'))).toBe('2028-02-29');
  });
  it('accepts decimal commas', () => { expect(parseNum('1,8')).toBe(1.8); expect(parseNum('abc')).toBeNull(); });
});

describe('day classification', () => {
  it('counts several activities on one day once', () => {
    expect(weekSummary(data([s(0, 'Strength Training'), s(0, 'Football')]), day(0), day(0)).done).toBe(1);
  });
  it('active rest does not count towards the goal; training wins over recovery', () => {
    const d = data([s(0, 'Yoga'), s(1, 'Mobility'), s(2, 'Stretching'), s(2, 'Running')]);
    const w = weekSummary(d, day(2), day(2));
    expect([w.done, w.active]).toEqual([1, 2]);
  });
  it('spec example 1: no reminder', () => {
    const d = data([s(0, 'Running'), s(1, 'Running'), s(2, 'Mobility'), s(3, 'Running'), s(6, 'Yoga')]);
    for (let i = 0; i < 7; i++) expect(restStatus(d, day(i)).remind).toBe(false);
  });
  it('spec example 2: reminder on Thursday only, not before', () => {
    const d = data([s(0, 'Running')]);
    expect([1, 2, 3].map((i) => restStatus(d, day(i)).remind)).toEqual([false, false, true]);
  });
  it('today is not a rest day until marked, and activity overrides', () => {
    const d = data([s(0, 'Running')]);
    expect(classifier(d, day(1))(day(1))).toBe('open');
    const marked = { ...d, restMarks: [day(1)] };
    expect(classifier(marked, day(1))(day(1))).toBe('complete');
    expect(restStatus(marked, day(1)).consecutive).toBe(1);
    expect(classifier({ ...marked, sessions: [...d.sessions, s(1, 'Running')] }, day(1))(day(1))).toBe('training');
  });
  it('reminder disappears after recovery and survives a met weekly goal', () => {
    const d = data([0, 1, 2, 3].map((i) => s(i, 'Running')));
    expect(weekSummary(d, day(6), day(6)).remaining).toBe(0);
    expect(restStatus(d, day(6)).remind).toBe(true);
    expect(restStatus({ ...d, sessions: [...d.sessions, s(6, 'Mobility')] }, day(6)).remind).toBe(false);
  });
  it('first launch has no rest history, and weeks reset on Monday', () => {
    expect(restStatus(data(), MON)).toEqual({ consecutive: 0, before: 0, remind: false });
    expect(weekSummary(data([s(6, 'Running')]), day(7), day(7)).done).toBe(0);
  });
  it('mobility logged as a habit counts as active recovery', () => {
    const d = putRecord(data(), 'h-mobility', day(0), 10);
    expect(classifier(d, day(1))(day(0))).toBe('active');
  });
});

describe('habits', () => {
  it('weekly habits accumulate from workouts across days without duplicates', () => {
    const d = data([s(0, 'Strength Training'), s(2, 'Strength Training'), s(3, 'Football')]);
    expect(progress(d, habit(d, 'h-strength'), day(4)).value).toBe(2);
    expect(progress(d, habit(d, 'h-cardio'), day(4)).value).toBe(1);
  });
  it('manual corrections work both ways', () => {
    let d = data([s(0, 'Strength Training')]);
    const h = habit(d, 'h-strength');
    d = setTotal(d, h, day(2), 3); expect(progress(d, h, day(2)).value).toBe(3);
    d = setTotal(d, h, day(3), 0); expect(progress(d, h, day(3)).value).toBe(0);
    d = setTotal(d, h, day(3), 1); expect(progress(d, h, day(3)).value).toBe(1);
  });
  it('mobility sessions add minutes; values may exceed the target', () => {
    let d = data([s(0, 'Mobility', { duration: 15 })]);
    expect(progress(d, habit(d, 'h-mobility'), day(0))).toMatchObject({ value: 15, done: true });
    d = setTotal(d, habit(d, 'h-protein'), day(0), 170);
    expect(progress(d, habit(d, 'h-protein'), day(0))).toMatchObject({ value: 170, done: true, ratio: 1 });
  });
  it('changing a target keeps past days as they were', () => {
    let d = putRecord(data(), 'h-protein', day(0), 150);
    const h = withVersion(habit(d, 'h-protein'), { ...versionAt(habit(d, 'h-protein'), day(3)), from: day(3), target: 180 });
    expect(progress(d, h, day(0)).done).toBe(true);
    expect(progress(d, h, day(3)).target).toBe(180);
  });
});

describe('backup', () => {
  const d = data([s(0, 'Running', { duration: 30 })]);
  it('round-trips', () => expect(parseBackup(JSON.stringify(d))).toEqual({ ok: true, data: d }));
  it('rejects damaged files', () => {
    expect(parseBackup('{oops').ok).toBe(false);
    expect(parseBackup('{}').ok).toBe(false);
    expect(parseBackup(JSON.stringify({ ...d, sessions: [{ id: 'x' }] })).ok).toBe(false);
  });
});

describe('calendar dots and German input', () => {
  it('marks a day with training and mobility as both', () => {
    const d = data([s(0, 'Strength Training'), s(0, 'Mobility'), s(1, 'Running'), s(2, 'Stretching')]);
    const mark = dayMarker(d, day(3));
    expect([0, 1, 2].map((i) => mark(day(i)))).toEqual(['both', 'training', 'active']);
    expect(dayMarker(putRecord(d, 'h-mobility', day(1), 10), day(3))(day(1))).toBe('both');
  });
  it('reads German numbers', () => expect(['8.000', '22,5', '22.5', '1.250,5', '0.125'].map(parseNum)).toEqual([8000, 22.5, 22.5, 1250.5, 0.125]));
});

describe('day plan', () => {
  const task: Task = { id: 't', title: 'Lesen', icon: 'read', time: '20:00', date: day(0), repeat: 'daily', done: [] };
  it('repeats, is ticked per day, and keeps the past on edit and delete', () => {
    let d = saveTask(data(), task, day(0), () => 'x');
    d = toggleDone(d, 't', day(1));
    expect(tasksOn(d, day(1))[0].done).toContain(day(1));
    const edited = saveTask(d, { ...task, time: '21:00' }, day(3), () => 'u');
    expect([tasksOn(edited, day(1))[0].time, tasksOn(edited, day(3))[0].time, tasksOn(edited, day(3)).length]).toEqual(['20:00', '21:00', 1]);
    const gone = removeFrom(d, 't', day(3));
    expect([tasksOn(gone, day(2)).length, tasksOn(gone, day(3)).length]).toEqual([1, 0]);
    expect(parseBackup(JSON.stringify(gone)).ok).toBe(true);
  });
  it('weekly and one-off tasks', () => {
    expect([occursOn({ ...task, repeat: 'weekly' }, day(7)), occursOn({ ...task, repeat: 'weekly' }, day(1)), occursOn({ ...task, repeat: 'none' }, day(1))]).toEqual([true, false, false]);
  });
});

describe('sick days', () => {
  it('are not rest days, stop the reminder and break the run', () => {
    let d = data([s(0, 'Running')]);
    expect(restStatus(d, day(3)).remind).toBe(true);
    d = setDayMark(d, day(3), 'sick');
    expect(restStatus(d, day(3))).toMatchObject({ remind: false, consecutive: 0 });
    expect(restStatus(d, day(5)).remind).toBe(false);
    expect(weekSummary(d, day(3), day(3))).toMatchObject({ sick: 1, complete: 2, done: 1 });
    expect(parseBackup(JSON.stringify(d)).ok).toBe(true);
    expect(classifier(setDayMark(d, day(3), null), day(4))(day(3))).toBe('complete');
  });
});

describe('diary', () => {
  it('keeps one entry per day, appends speech and survives a backup', () => {
    let d = setEntry(data(), day(0), 'Guter Tag.');
    d = setEntry(d, day(0), appendSpoken(entryFor(d, day(0)), ' Danach Sauna. '));
    expect([d.diary!.length, entryFor(d, day(0))]).toEqual([1, 'Guter Tag. Danach Sauna.']);
    expect(parseBackup(JSON.stringify(d)).ok).toBe(true);
    expect(setEntry(d, day(0), '  ').diary).toEqual([]);
  });
});
