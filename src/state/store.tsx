import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { toKey } from '../logic/dates';
import { defaultData } from '../logic/defaults';
import { validate } from '../logic/backup';
import { localize } from '../logic/localize';
import type { AppData } from '../logic/types';

const KEY = 'train.data.v1';

interface Loaded { data: AppData; problem: string | null; readOnly: boolean }
function load(): Loaded {
  const fresh = () => defaultData(toKey(new Date()));
  let raw: string | null;
  try { raw = localStorage.getItem(KEY); }
  catch { return { data: fresh(), readOnly: true, problem: 'Dieser Browser blockiert den Speicher, es wird nichts gesichert. Beende den privaten Modus und lade neu.' }; }
  if (raw === null) return { data: fresh(), problem: null, readOnly: false };
  try {
    const res = validate(JSON.parse(raw));
    if (res.ok) return { data: localize(res.data), problem: null, readOnly: false };
  } catch { /* handled below */ }
  // Never overwrite something we cannot read: keep a copy first.
  try {
    localStorage.setItem(`${KEY}.damaged.${Date.now()}`, raw);
    return { data: fresh(), readOnly: false, problem: 'Deine gespeicherten Daten konnten nicht gelesen werden. Eine Kopie bleibt in diesem Browser; importiere ein Backup zum Wiederherstellen.' };
  } catch {
    return { data: fresh(), readOnly: true, problem: 'Deine gespeicherten Daten konnten weder gelesen noch kopiert werden. Nichts wird überschrieben.' };
  }
}

interface Store {
  data: AppData; today: string; problem: string | null;
  update: (fn: (d: AppData) => AppData) => void;
}
const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(load);
  const [data, setData] = useState(initial.data);
  const [problem, setProblem] = useState(initial.problem);
  const [today, setToday] = useState(() => toKey(new Date()));
  const current = useRef(initial.data);

  const persist = useCallback((d: AppData) => {
    if (initial.readOnly) return;
    try { localStorage.setItem(KEY, JSON.stringify(d)); }
    catch { setProblem('Speichern fehlgeschlagen: Browserspeicher voll oder blockiert. Exportiere jetzt ein Backup.'); }
  }, [initial]);

  // Written synchronously on every change, so closing the app right after a tap loses nothing.
  const update = useCallback((fn: (d: AppData) => AppData) => {
    const next = fn(current.current);
    current.current = next;
    persist(next);
    setData(next);
  }, [persist]);

  useEffect(() => {
    persist(current.current);
    navigator.storage?.persist?.().catch(() => {});
    const tick = () => setToday(toKey(new Date()));
    const timer = setInterval(tick, 30_000);
    const onStorage = (e: StorageEvent) => {
      if (e.key !== KEY || !e.newValue) return;
      try { const r = validate(JSON.parse(e.newValue)); if (r.ok) { current.current = r.data; setData(r.data); } } catch { /* ignore */ }
    };
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('storage', onStorage);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); window.removeEventListener('storage', onStorage); };
  }, [persist]);

  return <Ctx.Provider value={{ data, today, problem, update }}>{children}</Ctx.Provider>;
}
