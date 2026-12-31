import type { ActivityType, Intensity } from './types';
/** Stored values stay language-neutral; only what is shown is German. */
export const TYPE_LABEL: Record<ActivityType, string> = {
  'Strength Training': 'Krafttraining', Football: 'Fußball', Running: 'Laufen', Cycling: 'Radfahren', Swimming: 'Schwimmen',
  Calisthenics: 'Calisthenics', Mobility: 'Mobility', Stretching: 'Stretching', Flexibility: 'Flexibilität', Yoga: 'Yoga', Other: 'Sonstiges',
};
export const INTENSITY_LABEL: Record<Intensity, string> = { Low: 'Niedrig', Medium: 'Mittel', High: 'Hoch' };
