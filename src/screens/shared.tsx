import { ChevronRight, Check, Minus, Plus, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../state/store';
import { ACTIVITY_ICON, Bar, Button, IconButton, Sheet, Tile } from '../ui/components';
import { progress, quickStep, resetManual, setTotal } from '../logic/habits';
import { dayMarker, MARK_LABEL, type DayType, weekSummary } from '../logic/days';
import { fmt, fmtLong } from '../logic/dates';
import type { Habit, Session } from '../logic/types';
import { INTENSITY_LABEL, TYPE_LABEL } from '../logic/labels';
import { inputNum, num, parseNum, round2 } from '../logic/util';

export function sessionMeta(s: Session) {
  const sets = s.exercises?.reduce((a, e) => a + e.sets.length, 0);
  return [s.name ? TYPE_LABEL[s.type] : null, s.exercises && `${s.exercises.length} Übung${s.exercises.length > 1 ? 'en' : ''}, ${sets} ${sets === 1 ? 'Satz' : 'Sätze'}`,
    s.duration && `${num(s.duration)} Min.`, s.distance !== undefined && `${num(s.distance)} km`, s.intensity && `Intensität: ${INTENSITY_LABEL[s.intensity]}`].filter(Boolean).join(' · ');
}
export function SessionRow({ s, onClick, showDate }: { s: Session; onClick: () => void; showDate?: boolean }) {
  const Icon = ACTIVITY_ICON[s.type];
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 border-b border-line py-3 text-left">
      <Tile tone={s.category === 'training' ? 'train' : 'move'}><Icon size={19} strokeWidth={1.75} /></Tile>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium">{s.name || TYPE_LABEL[s.type]}</span>
        <span className="block truncate text-[13px] text-muted">{[showDate && fmtLong(s.date), sessionMeta(s)].filter(Boolean).join(' · ') || MARK_LABEL[s.category === 'training' ? 'training' : 'active']}</span>
      </span>
      <ChevronRight size={17} className="shrink-0 text-muted" />
    </button>
  );
}

export const DOT: Record<DayType, string> = { training: 'bg-train', active: 'bg-move', sick: 'bg-sick', complete: 'bg-rest', open: 'border border-dashed border-rest' };
const SHORT: Record<DayType, string> = { training: 'Training', active: 'Aktiv', sick: 'Krank', complete: 'Ruhe', open: '' };

export function WeekStrip({ date, onDay }: { date: string; onDay: (d: string) => void }) {
  const { data, today } = useStore();
  const w = weekSummary(data, date, today);
  const mark = dayMarker(data, today);
  return (
    <>
      <div className="grid grid-cols-7 gap-1 py-3">
        {w.days.map(({ date, type }) => {
          const acts = data.sessions.filter((s) => s.date === date);
          const main = acts.find((s) => s.category === 'training') ?? acts[0];
          const Icon = main && ACTIVITY_ICON[main.type];
          return (
            <button key={date} type="button" disabled={date > today} onClick={() => onDay(date)}
              aria-label={`${fmtLong(date)}: ${MARK_LABEL[mark(date)]}${acts.length ? `, ${acts.map((s) => TYPE_LABEL[s.type]).join(', ')}` : ''}`}
              className={`flex min-w-0 flex-col items-center gap-1.5 rounded-xl py-2 disabled:!opacity-50 ${date === today ? 'bg-tile' : ''}`}>
              <span className="text-[11px] text-muted">{fmt(date, { weekday: 'short' })}</span>
              <span className={`grid size-8 place-items-center rounded-full ${mark(date) === 'both' ? 'dot-both text-white' : type === 'training' ? 'bg-train text-white' : type === 'active' ? 'bg-move text-white' : type === 'sick' ? 'bg-sick text-white' : type === 'complete' ? 'bg-rest/45' : 'border border-dashed border-rest'}`}>
                {Icon ? <Icon size={16} strokeWidth={1.75} /> : <span className="text-[12px]">{Number(date.slice(8))}</span>}
              </span>
              <span className="h-3.5 text-[10px] leading-3.5 text-muted">{SHORT[type]}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

export function GoalLine({ date }: { date: string }) {
  const { data, today } = useStore();
  const w = weekSummary(data, date, today);
  return (
    <div className="pb-1">
      <div className="mb-2 flex justify-between text-[14px]">
        <span><b className="font-semibold">{w.done} / {w.target}</b> Trainingstage</span>
        <span className="text-muted">{w.remaining ? `noch ${w.remaining}` : 'Wochenziel erreicht'}</span>
      </div>
      <Bar ratio={Math.min(1, w.done / w.target)} label="Wöchentliches Trainingsziel" />
    </div>
  );
}

/** One habit with its quick controls. `date` is the day being edited. */
export function HabitRow({ habit, date, onEdit }: { habit: Habit; date: string; onEdit?: () => void }) {
  const { data, update } = useStore();
  const [open, setOpen] = useState(false);
  const p = progress(data, habit, date);
  const weekly = p.v.frequency === 'weekly';
  const step = p.v.measure === 'sessions' && weekly ? 1 : quickStep(p.target, p.v.unit);
  const set = (total: number) => update((d) => setTotal(d, habit, date, Math.max(0, round2(total))));
  const checkbox = p.v.kind === 'check' && !weekly;
  const text = `${num(p.value)} / ${num(p.target)}${p.v.unit ? ` ${p.v.unit}` : ''}`;
  const adjusted = p.auto > 0 && p.manual !== 0;
  return (
    <div className="border-b border-line py-3">
      <div className="flex items-center gap-2">
        <button type="button" role="checkbox" aria-checked={p.done} aria-label={`${habit.name} erledigt`}
          onClick={() => set(p.done ? 0 : p.target)}
          className="grid size-11 shrink-0 place-items-center">
          <span className={`grid size-6 place-items-center rounded-full border ${p.done ? 'border-sage bg-sage text-white' : 'border-rest'}`}>{p.done && <Check size={15} strokeWidth={3} />}</span>
        </button>
        <button type="button" className="min-w-0 flex-1 py-1 text-left" onClick={() => (onEdit ? onEdit() : p.v.kind === 'number' && setOpen(true))}>
          <span className="block break-words text-[15px] font-medium">{habit.name}</span>
          <span className="block text-[13px] text-muted">
            {checkbox ? (p.done ? 'Erledigt' : habit.description || 'Noch offen') : text}{p.auto > 0 ? ` · ${num(p.auto)} autom.` : ''}
          </span>
        </button>
        {!checkbox && (
          <div className="flex shrink-0 items-center">
            <IconButton label={`${habit.name}: ${num(step)} abziehen`} disabled={p.value <= 0} onClick={() => set(p.value - step)}><Minus size={17} /></IconButton>
            <button type="button" onClick={() => setOpen(true)} aria-label={`${habit.name}: Wert eingeben`} className="min-h-11 min-w-12 rounded-xl bg-tile px-1 text-[13px] font-medium">{num(p.value)}</button>
            <IconButton label={`${habit.name}: ${num(step)} hinzufügen`} onClick={() => set(p.value + step)}><Plus size={17} /></IconButton>
          </div>
        )}
      </div>
      {p.v.kind === 'number' && <div className="ml-13 mt-1"><Bar ratio={p.ratio} label={`Fortschritt ${habit.name}`} /></div>}
      {adjusted && (
        <p className="ml-13 mt-1 flex items-center gap-1 text-[12px] text-muted">
          Manuell angepasst ({p.manual > 0 ? '+' : ''}{num(p.manual)})
          <button type="button" className="inline-flex min-h-8 items-center gap-1 px-2 text-sage" onClick={() => update((d) => resetManual(d, habit, date))}><RotateCcw size={12} />Zurücksetzen</button>
        </p>
      )}
      {open && <ValueSheet title={habit.name} unit={p.v.unit} value={p.value} hint={`${weekly ? 'Summe der Woche' : fmtLong(date)} · Ziel ${num(p.target)} ${p.v.unit}`} onSave={set} onClose={() => setOpen(false)} />}
    </div>
  );
}

function ValueSheet({ title, unit, value, hint, onSave, onClose }: { title: string; unit: string; value: number; hint: string; onSave: (n: number) => void; onClose: () => void }) {
  const [text, setText] = useState(value ? inputNum(value) : '');
  const n = text.trim() ? parseNum(text) : 0;
  const valid = n !== null && n >= 0;
  const save = () => { if (valid) { onSave(n); onClose(); } };
  return (
    <Sheet title={title} onClose={onClose} footer={<Button variant="primary" className="flex-1" disabled={!valid} onClick={save}>Speichern</Button>}>
      <p className="mb-3 text-[13px] text-muted">{hint}</p>
      <div className="flex items-center gap-3">
        <input autoFocus className="field !text-2xl" inputMode="decimal" aria-label={`Wert ${title}`} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} />
        <span className="text-muted">{unit}</span>
      </div>
      {!valid && <p role="alert" className="mt-2 text-[14px] text-danger">Gib eine Zahl ab 0 ein.</p>}
    </Sheet>
  );
}

export const dateSub = (d: string) => fmt(d, { weekday: 'long', day: 'numeric', month: 'long' });
