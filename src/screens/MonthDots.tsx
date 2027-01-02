import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../state/store';
import { dayMarker, MARK_LABEL, type DayMark } from '../logic/days';
import { addDays, fmt, fmtLong, fromKey, toKey, weekDays } from '../logic/dates';

const FILL: Record<DayMark, string> = { training: 'bg-train', active: 'bg-move', sick: 'bg-sick', both: 'dot-both', complete: 'bg-rest', open: 'border border-rest/70' };

export function DateHero({ message }: { message: string }) {
  const { today } = useStore();
  return (
    <header className="mb-3">
      <h1 aria-label={fmtLong(today)} className="flex items-center gap-3">
        <span aria-hidden className="text-[56px] font-bold leading-none tracking-tighter tabular-nums">{fromKey(today).getDate()}</span>
        <span aria-hidden className="min-w-0 leading-tight">
          <span className="block text-[19px] font-semibold uppercase">{fmt(today, { month: 'long' })}</span>
          <span className="block text-[15px] font-normal text-muted">{fmt(today, { weekday: 'long' })}, {today.slice(0, 4)}</span>
        </span>
      </h1>
      <p className="mt-1 text-[13px] text-muted">{message}</p>
    </header>
  );
}

export function DotLegend() {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-3 gap-y-1 p-0 text-[11px] text-muted">
      {([['training', 'Training'], ['active', 'Mobility / Aktiv'], ['both', 'Beides'], ['sick', 'Krank'], ['complete', 'Ruhe']] as const).map(([k, label]) => (
        <li key={k} className="flex items-center gap-1"><span className={`size-2.5 rounded-full ${FILL[k]}`} />{label}</li>
      ))}
    </ul>
  );
}

export function MonthDots({ onDay }: { onDay: (d: string) => void }) {
  const { data, today } = useStore();
  const current = today.slice(0, 8) + '01';
  const [month, setMonth] = useState(current);
  const mark = dayMarker(data, today);
  const shift = (n: number) => { const d = fromKey(month); d.setMonth(d.getMonth() + n); setMonth(toKey(d)); };
  const cells: (string | null)[] = Array((fromKey(month).getDay() + 6) % 7).fill(null);
  for (let k = month; k.slice(0, 7) === month.slice(0, 7); k = addDays(k, 1)) cells.push(k);
  const todayColumn = (fromKey(today).getDay() + 6) % 7;
  const arrow = 'grid h-9 w-7 shrink-0 place-items-center rounded-lg text-muted disabled:opacity-30';
  return (
    <section aria-label="Monatsübersicht" className="min-w-0">
      <div className="flex h-9 items-center justify-between">
        <button type="button" aria-label="Vorheriger Monat" className={arrow} onClick={() => shift(-1)}><ChevronLeft size={16} /></button>
        <p className="truncate text-[12px] text-muted">{fmt(month, { month: 'short', year: 'numeric' })}</p>
        <button type="button" aria-label="Nächster Monat" className={arrow} disabled={month >= current} onClick={() => shift(1)}><ChevronRight size={16} /></button>
      </div>
      <div className="grid grid-cols-7 gap-[3px]">
        {weekDays(today).map((d, i) => <span key={d} aria-hidden className={`text-center text-[10px] ${i === todayColumn && month === current ? 'font-bold text-ink' : 'text-muted'}`}>{fmt(d, { weekday: 'narrow' })}</span>)}
        {cells.map((date, i) => date ? (
          <button key={date} type="button" disabled={date > today} onClick={() => onDay(date)} aria-current={date === today ? 'date' : undefined}
            aria-label={`Kalender ${fmtLong(date)}: ${MARK_LABEL[mark(date)]}`} className="grid aspect-square min-w-0 place-items-center p-0 disabled:!opacity-60">
            <span className={`block size-full rounded-full ${FILL[mark(date)]} ${date === today ? 'outline-2 outline-offset-1 outline-ink' : ''}`} />
          </button>
        ) : <span key={i} />)}
      </div>
    </section>
  );
}
