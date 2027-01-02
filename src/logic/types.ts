export const ACTIVITY_TYPES = ['Strength Training','Football','Running','Cycling','Swimming','Calisthenics','Mobility','Stretching','Flexibility','Yoga','Other'] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];
export type Category = 'training' | 'recovery';
export type Intensity = 'Low' | 'Medium' | 'High';
/** YYYY-MM-DD in the user's local timezone */
export type DateKey = string;

export interface SetEntry { id: string; reps: number; weight: number }
export interface ExerciseEntry { id: string; exerciseId: string; sets: SetEntry[] }
export interface Session {
  id: string; date: DateKey; type: ActivityType; category: Category; createdAt: number;
  name?: string; duration?: number; distance?: number; intensity?: Intensity; notes?: string;
  exercises?: ExerciseEntry[];
}
export interface Exercise { id: string; name: string }

export type Frequency = 'daily' | 'weekly';
export type HabitKind = 'number' | 'check';
export type Measure = 'sessions' | 'minutes' | 'km';
/** Settings that can change over time. Each version applies from `from`, so past periods stay as they were. */
export interface HabitVersion { from: DateKey; frequency: Frequency; kind: HabitKind; target: number; unit: string; active: boolean; measure: Measure }
export interface Habit {
  id: string; name: string; description: string; category: string; createdAt: DateKey;
  countsAsRecovery: boolean; versions: HabitVersion[];
}
/** Manual amount for one habit on one day. Can be negative to correct an automatic count. */
export interface HabitRecord { habitId: string; date: DateKey; value: number }
export interface Measurement { id: string; date: DateKey; kg: number }

export type SourceKey = ActivityType | 'Bodyweight';
export type Mapping = Partial<Record<SourceKey, string>>;

export type Repeat = 'none' | 'daily' | 'weekly';
export interface Task {
  id: string; title: string; icon: string; time: string; duration?: number;
  /** First day it appears; `until` ends a series. */
  date: DateKey; until?: DateKey; repeat: Repeat; done: DateKey[];
}

export interface AppData {
  version: 1;
  startDate: DateKey;
  sessions: Session[];
  exercises: Exercise[];
  habits: Habit[];
  records: HabitRecord[];
  restMarks: DateKey[];
  measurements: Measurement[];
  mappings: { from: DateKey; map: Mapping }[];
  weeklyTargets: { from: DateKey; value: number }[];
  startWeight: number;
  targetWeight: number;
  tasks?: Task[];
  sickDays?: DateKey[];
  diary?: { date: DateKey; text: string }[];
  lastExport?: DateKey;
}
