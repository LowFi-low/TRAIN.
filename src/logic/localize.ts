import type { AppData } from './types';

// Starter habits created by the English version. Renamed only while still unchanged.
const NAMES: Record<string, [string, string]> = {
  'h-water': ['Water', 'Wasser'], 'h-steps': ['Steps', 'Schritte'], 'h-sleep': ['Sleep', 'Schlaf'],
  'h-strength': ['Strength training', 'Krafttraining'], 'h-cardio': ['Football / Cardio', 'Fußball / Cardio'],
  'h-weigh': ['Bodyweight measurement', 'Körpergewicht messen'],
};
const CATEGORIES: Record<string, string> = { Nutrition: 'Ernährung', Movement: 'Bewegung', Recovery: 'Erholung', Training: 'Training', Body: 'Körper', Mind: 'Kopf', General: 'Allgemein' };
const UNITS: Record<string, string> = { liters: 'Liter', hours: 'Stunden', minutes: 'Minuten', sessions: 'Einheiten', time: 'Mal' };

export const localize = (d: AppData): AppData => ({
  ...d,
  habits: d.habits.map((h) => (!h.id.startsWith('h-') ? h : {
    ...h,
    name: NAMES[h.id]?.[0] === h.name ? NAMES[h.id][1] : h.name,
    category: CATEGORIES[h.category] ?? h.category,
    versions: h.versions.map((v) => ({ ...v, unit: UNITS[v.unit] ?? v.unit })),
  })),
});
