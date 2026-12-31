export const uid = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
/** German input: "1,8" and "8.000" (thousands), "1.8" also works. Returns null for empty or invalid input. */
export const parseNum = (s: string): number | null => {
  let t = s.trim();
  if (/^-?[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '');
  t = t.replace(',', '.');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};
export const num = (n: number) => (Math.round(n * 100) / 100).toLocaleString('de-DE', { maximumFractionDigits: 2 });
/** A number as it should appear inside an input field. */
export const inputNum = (n: number) => String(n).replace('.', ',');
export const round2 = (n: number) => Math.round(n * 100) / 100;
