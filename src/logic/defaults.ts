import { weekStart } from './dates';
import type { AppData, DateKey, Frequency, Habit, HabitKind, Measure } from './types';

export function defaultData(today: DateKey): AppData {
  const h = (id: string, name: string, category: string, frequency: Frequency, target: number, unit: string, measure: Measure = 'sessions', countsAsRecovery = false, kind: HabitKind = 'number'): Habit => ({
    id, name, category, description: '', createdAt: today, countsAsRecovery,
    versions: [{ from: today, frequency, kind, target, unit, active: true, measure }],
  });
  return {
    version: 1, startDate: today, sessions: [], exercises: [], records: [], restMarks: [], measurements: [],
    habits: [
      h('h-protein', 'Protein', 'Ernährung', 'daily', 150, 'g'),
      h('h-water', 'Wasser', 'Ernährung', 'daily', 2.5, 'Liter'),
      h('h-steps', 'Schritte', 'Bewegung', 'daily', 8000, ''),
      h('h-mobility', 'Mobility', 'Erholung', 'daily', 10, 'Minuten', 'minutes', true),
      h('h-sleep', 'Schlaf', 'Erholung', 'daily', 8, 'Stunden'),
      h('h-strength', 'Krafttraining', 'Training', 'weekly', 3, 'Einheiten'),
      h('h-cardio', 'Fußball / Cardio', 'Training', 'weekly', 2, 'Einheiten'),
      h('h-weigh', 'Körpergewicht messen', 'Körper', 'weekly', 1, 'Mal'),
    ],
    mappings: [{ from: weekStart(today), map: {
      'Strength Training': 'h-strength', Football: 'h-cardio', Running: 'h-cardio', Cycling: 'h-cardio', Swimming: 'h-cardio',
      Mobility: 'h-mobility', Stretching: 'h-mobility', Flexibility: 'h-mobility', Bodyweight: 'h-weigh',
    } }],
    weeklyTargets: [{ from: weekStart(today), value: 4 }],
    startWeight: 75, targetWeight: 85,
  };
}
