import { CalendarCheck, Dumbbell, History as HistoryIcon, Settings as SettingsIcon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStore } from './state/store';
import { IconButton, useConfirm } from './ui/components';
import { Today } from './screens/Today';
import { Training } from './screens/Training';
import { Habits } from './screens/Habits';
import { History, type HistoryView } from './screens/History';
import { Settings } from './screens/Settings';
import { SessionForm, clearDraft, hasDraft, type FormRequest } from './screens/SessionForm';

const NAV = [['today', 'Heute', Sun], ['training', 'Training', Dumbbell], ['habits', 'Gewohnheiten', CalendarCheck], ['history', 'Verlauf', HistoryIcon]] as const;
type Page = (typeof NAV)[number][0] | 'options';
const fromHash = (): Page => { const h = location.hash.slice(1); return h === 'options' || NAV.some(([id]) => id === h) ? (h as Page) : 'today'; };

export default function App() {
  const { problem, today } = useStore();
  const [page, setPage] = useState<Page>(fromHash);
  const [form, setForm] = useState<FormRequest | null>(null);
  const confirm = useConfirm();
  // Starting something new must not silently overwrite a half-logged entry.
  const openForm = (r: FormRequest) => {
    const fresh = !r.resume && (!r.session || r.duplicate);
    if (!fresh || !hasDraft()) return setForm(r);
    confirm({ title: 'Entwurf ersetzen?', body: 'Du hast einen halb ausgefüllten Eintrag. Ein neuer verwirft ihn. Zum Behalten abbrechen und unter „Heute“ auf „Fortsetzen“ tippen.', confirm: 'Neu beginnen', run: () => { clearDraft(); setForm(r); } });
  };
  const [history, setHistory] = useState<HistoryView>({ tab: 'activities' });
  useEffect(() => { const on = () => setPage(fromHash()); addEventListener('hashchange', on); return () => removeEventListener('hashchange', on); }, []);
  const go = (p: Page) => { location.hash = p; setPage(p); scrollTo(0, 0); };
  useEffect(() => { scrollTo(0, 0); }, [page]);

  return (
    <div className="min-h-dvh md:pl-52">
      <nav aria-label="Hauptmenü" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:w-52 md:border-r md:border-t-0 md:px-3 md:pt-8">
        <p className="hidden px-3 pb-8 text-[19px] font-bold tracking-tight md:block">HABIT.</p>
        <ul className="flex md:flex-col md:gap-1">
          {NAV.map(([id, label, Icon]) => (
            <li key={id} className="flex-1">
              <button type="button" onClick={() => go(id)} aria-current={page === id ? 'page' : undefined}
                className={`flex min-h-15 w-full flex-col items-center justify-center gap-1 text-[11px] font-medium md:min-h-11 md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-3 md:text-[15px] ${page === id ? 'text-sage md:bg-tile md:text-ink' : 'text-muted'}`}>
                <Icon size={21} strokeWidth={1.75} />{label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mx-auto max-w-5xl px-5 pb-28 pt-[max(12px,env(safe-area-inset-top))] sm:px-8 md:pb-16 md:pt-6">
        <div className="mb-2 flex min-h-11 items-center justify-between">
          <p className="text-[15px] font-bold tracking-tight md:invisible">HABIT.</p>
          <IconButton label="Einstellungen" onClick={() => go('options')} className={page === 'options' ? 'bg-tile !text-ink' : ''}><SettingsIcon size={20} strokeWidth={1.75} /></IconButton>
        </div>
        {import.meta.env.VITE_SINGLE && <p className="mb-4 text-[12px] text-muted">Vorschau zum Ausprobieren. Für echte Einträge die gehostete App installieren; per Export und Import ziehen deine Daten um.</p>}
        {problem && <p role="alert" className="mb-4 rounded-xl border border-danger/40 p-3 text-[14px] text-danger">{problem}</p>}
        <main key={today}>
          {page === 'today' && <Today log={openForm} />}
          {page === 'training' && <Training log={openForm} openExercise={(exercise) => { setHistory({ tab: 'exercises', exercise }); go('history'); }} />}
          {page === 'habits' && <Habits />}
          {page === 'history' && <History view={history} setView={setHistory} log={openForm} />}
          {page === 'options' && <Settings manageHabits={() => go('habits')} />}
        </main>
      </div>
      {form && <SessionForm request={form} onClose={() => { setForm(null); dispatchEvent(new Event('train:form-closed')); }} />}
    </div>
  );
}
