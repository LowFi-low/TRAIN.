import { AlarmClock, BookOpen, Briefcase, Check, ChevronLeft, ChevronRight, Circle, Dumbbell, Moon, Move, Plus, Repeat as RepeatIcon, ShoppingBag, Trash2, Utensils } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStore } from '../state/store';
import { Button, Empty, Field, IconButton, Section, Segmented, Sheet, useConfirm } from '../ui/components';
import { removeFrom, saveTask, tasksOn, toggleDone } from '../logic/plan';
import { addDays, fmt, fmtLong, isDateKey, weekDays } from '../logic/dates';
import type { Repeat, Task } from '../logic/types';
import { uid } from '../logic/util';

const ICONS = {
  circle: [Circle, 'Aufgabe'], wake: [AlarmClock, 'Aufwachen'], sleep: [Moon, 'Schlafen'], train: [Dumbbell, 'Training'],
  move: [Move, 'Mobility'], food: [Utensils, 'Essen'], work: [Briefcase, 'Arbeit'], read: [BookOpen, 'Lesen'], shop: [ShoppingBag, 'Einkauf'],
} as const;
const iconOf = (k: string) => ICONS[k as keyof typeof ICONS] ?? ICONS.circle;

const clock = () => new Date().toTimeString().slice(0, 5);
const endTime = (start: string, min: number) => {
  const t = (Number(start.slice(0, 2)) * 60 + Number(start.slice(3)) + min) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

export function Timeline() {
  const { data, today, update } = useStore();
  const [picked, setPicked] = useState<string | null>(null);
  const [edit, setEdit] = useState<Task | 'new' | null>(null);
  const [now, setNow] = useState(clock);
  useEffect(() => { const t = setInterval(() => setNow(clock()), 30_000); return () => clearInterval(t); }, []);
  const day = picked ?? today;
  const list = tasksOn(data, day);
  const nowAt = day === today ? list.filter((t) => t.time <= now).length : -1;
  const choose = (d: string) => setPicked(d === today ? null : d);

  const Now = () => (
    <li aria-label={`Jetzt, ${now}`} className="flex items-center gap-2 py-1">
      <span className="w-11 shrink-0 text-[12px] font-bold tabular-nums">{now}</span>
      <span className="h-px flex-1 bg-sage" />
    </li>
  );

  return (
    <div className="mb-9 max-w-xl">
      <Section title="Tagesplan" action={<Button variant="ghost" className="!px-1" onClick={() => setEdit('new')}><Plus size={16} />Aufgabe</Button>}>
        <div className="flex items-center justify-between">
          <IconButton label="Vorherige Woche" onClick={() => choose(addDays(day, -7))}><ChevronLeft size={18} /></IconButton>
          <p className="text-[13px] text-muted">{day === today ? 'Heute' : fmtLong(day)}</p>
          <IconButton label="Nächste Woche" onClick={() => choose(addDays(day, 7))}><ChevronRight size={18} /></IconButton>
        </div>
        <div className="grid grid-cols-7 gap-1 pb-3">
          {weekDays(day).map((d) => (
            <button key={d} type="button" aria-pressed={d === day} aria-label={`Plan für ${fmtLong(d)}`} onClick={() => choose(d)} className="flex min-w-0 flex-col items-center gap-1 py-1">
              <span className="text-[11px] text-muted">{fmt(d, { weekday: 'short' }).replace('.', '')}</span>
              <span className={`grid size-9 place-items-center rounded-full text-[15px] font-semibold ${d === day ? 'bg-sage text-white' : d === today ? 'text-sage' : ''}`}>{Number(d.slice(8))}</span>
            </button>
          ))}
        </div>

        {!list.length && <Empty>Noch nichts geplant. Füge eine Aufgabe mit Uhrzeit hinzu.</Empty>}
        <ol className="m-0 list-none p-0">
          {list.map((t, i) => {
            const [Icon] = iconOf(t.icon);
            const done = t.done.includes(day);
            return (
              <div key={t.id} className="contents">
                {i === nowAt && <Now />}
                <li className="flex items-stretch gap-2">
                  <span className="w-11 shrink-0 pt-4 text-[12px] tabular-nums text-muted">{t.time}</span>
                  <span aria-hidden className="relative flex w-12 shrink-0 justify-center">
                    {list.length > 1 && <span className={`absolute left-1/2 w-0.5 -translate-x-1/2 bg-line ${i === 0 ? 'bottom-0 top-6' : i === list.length - 1 ? 'top-0 h-6' : 'inset-y-0'}`} />}
                    <span className={`relative mt-1 grid size-12 place-items-center rounded-full ${done ? 'bg-sage text-white' : 'bg-tile text-sage'}`}><Icon size={20} strokeWidth={1.75} /></span>
                  </span>
                  <button type="button" className="min-h-18 min-w-0 flex-1 py-2 pl-1 text-left" onClick={() => setEdit(t)}>
                    <span className="flex items-center gap-1 text-[12px] text-muted">
                      {t.duration ? `${t.time}–${endTime(t.time, t.duration)} (${t.duration} Min.)` : t.time}
                      {t.repeat !== 'none' && <RepeatIcon size={12} aria-label="wiederholt" />}
                    </span>
                    <span className={`block break-words text-[16px] font-semibold ${done ? 'text-muted line-through' : ''}`}>{t.title}</span>
                  </button>
                  <button type="button" role="checkbox" aria-checked={done} aria-label={`${t.title} abhaken`} disabled={day > today}
                    onClick={() => update((d) => toggleDone(d, t.id, day))} className="grid size-11 shrink-0 place-items-center self-center">
                    <span className={`grid size-7 place-items-center rounded-full border-2 border-sage ${done ? 'bg-sage text-white' : ''}`}>{done && <Check size={16} strokeWidth={3} />}</span>
                  </button>
                </li>
              </div>
            );
          })}
          {list.length > 0 && nowAt === list.length && <Now />}
        </ol>
      </Section>
      {edit && <TaskForm task={edit === 'new' ? null : edit} day={day} onClose={() => setEdit(null)} />}
    </div>
  );
}

function TaskForm({ task, day, onClose }: { task: Task | null; day: string; onClose: () => void }) {
  const { update } = useStore();
  const confirm = useConfirm();
  const [f, setF] = useState({
    title: task?.title ?? '', icon: task?.icon ?? 'circle', time: task?.time ?? '09:00', duration: String(task?.duration ?? ''),
    date: task?.repeat === 'none' || !task ? task?.date ?? day : day, repeat: (task?.repeat ?? 'none') as Repeat,
  });
  const [error, setError] = useState('');
  const set = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setError(''); };
  const series = !!task && task.repeat !== 'none';

  function save() {
    const title = f.title.trim();
    if (!title) return setError('Gib der Aufgabe einen Namen.');
    if (!/^\d{2}:\d{2}/.test(f.time)) return setError('Wähle eine Uhrzeit.');
    if (!isDateKey(f.date)) return setError('Wähle ein Datum.');
    const duration = f.duration.trim() ? Number(f.duration) : undefined;
    if (duration !== undefined && !(Number.isInteger(duration) && duration > 0 && duration <= 1440)) return setError('Dauer: 1 bis 1440 Minuten.');
    const next: Task = { id: task?.id ?? uid(), title, icon: f.icon, time: f.time.slice(0, 5), ...(duration && { duration }), date: f.date, repeat: f.repeat, done: [] };
    update((d) => saveTask(d, next, day, uid));
    onClose();
  }
  const remove = () => confirm({
    title: 'Aufgabe löschen?', confirm: 'Löschen',
    body: series ? `„${task!.title}“ wird ab ${fmtLong(day)} entfernt. Frühere Tage bleiben erhalten.` : `„${task!.title}“ wird entfernt.`,
    run: () => { update((d) => removeFrom(d, task!.id, day)); onClose(); },
  });

  return (
    <Sheet title={task ? 'Aufgabe bearbeiten' : 'Neue Aufgabe'} onClose={onClose} footer={<>
      {task && <Button variant="danger" onClick={remove}><Trash2 size={17} />Löschen</Button>}
      <Button variant="primary" className="flex-1" onClick={save}>Speichern</Button>
    </>}>
      <Field label="Name"><input className="field" value={f.title} maxLength={80} placeholder="z. B. Tagebuch schreiben" onChange={(e) => set({ title: e.target.value })} /></Field>
      <div role="group" aria-label="Symbol" className="mt-3 flex flex-wrap gap-1.5">
        {Object.entries(ICONS).map(([k, [Icon, label]]) => (
          <button key={k} type="button" aria-label={label} title={label} aria-pressed={f.icon === k} onClick={() => set({ icon: k })}
            className={`grid size-11 place-items-center rounded-full ${f.icon === k ? 'bg-sage text-white' : 'bg-tile'}`}><Icon size={19} strokeWidth={1.75} /></button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Field label="Uhrzeit"><input type="time" className="field" value={f.time} onChange={(e) => set({ time: e.target.value })} /></Field>
        <Field label="Dauer, Min. (optional)"><input className="field" inputMode="numeric" value={f.duration} onChange={(e) => set({ duration: e.target.value })} /></Field>
      </div>
      {!series && <Field label="Datum" className="mt-3"><input type="date" className="field" value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>}
      <div className="mt-3"><Segmented label="Wiederholung" value={f.repeat} onChange={(repeat) => set({ repeat })} options={[['none', 'Einmal'], ['daily', 'Täglich'], ['weekly', 'Wöchentlich']]} /></div>
      {series && <p className="mt-2 text-[12px] text-muted">Änderungen gelten ab {fmtLong(day)}.</p>}
      {error && <p role="alert" className="mt-3 text-[14px] text-danger">{error}</p>}
    </Sheet>
  );
}
