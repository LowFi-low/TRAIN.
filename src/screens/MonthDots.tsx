import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../state/store';
import { IconButton } from '../ui/components';
import { dayMarker, MARK_LABEL, type DayMark } from '../logic/days';
import { addDays, fmt, fmtLong, fromKey, toKey, weekDays } from '../logic/dates';

const FILL: Record<DayMark, string> = { training: 'bg-train', active: 'bg-move', sick: 'bg-sick', both: 'dot-both', complete: 'bg-rest', open: 'border border-rest/70' };

export function DateHero({ message }: { message: string }) {
  const { today } = useStore();
  return (
    <header className="mb-4 max-w-md">
      <h1 aria-label={fmtLong(today)}>
        <span aria-hidden className="block text-[96px] font-bold leading-none tracking-tighter tabular-nums">{fromKey(today).getDate()}</span>
        <span aria-hidden className="mt-3 flex items-end justify-between text-[26px] leading-tight">
          <span className="font-semibold uppercase">{fmt(today, { month: 'long' })}</span>
          <span className="font-medium text-muted">{fmt(today, { weekday: 'short' }).replace('.', '')}</span>
        </span>
        <span aria-hidden className="block text-[22px] font-normal leading-tight text-muted">{today.slice(0, 4)}</span>
      </h1>
      <p className="mt-3 text-[15px] text-muted">{message}</p>
    </header>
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
  return (
    <section aria-label="Monatsübersicht" className="mb-9 max-w-md">
      <div className="flex items-center justify-between">
        <IconButton label="Vorheriger Monat" onClick={() => shift(-1)}><ChevronLeft size={18} /></IconButton>
        <p className="text-[13px] text-muted">{fmt(month, { month: 'long', year: 'numeric' })}</p>
        <IconButton label="Nächster Monat" disabled={month >= current} onClick={() => shift(1)}><ChevronRight size={18} /></IconButton>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {weekDays(today).map((d, i) => <span key={d} aria-hidden className={`pb-1 text-center text-[11px] ${i === todayColumn && month === current ? 'font-bold text-ink' : 'text-muted'}`}>{fmt(d, { weekday: 'narrow' })}</span>)}
        {cells.map((date, i) => date ? (
          <button key={date} type="button" disabled={date > today} onClick={() => onDay(date)} aria-current={date === today ? 'date' : undefined}
            aria-label={`Kalender ${fmtLong(date)}: ${MARK_LABEL[mark(date)]}`} className="grid aspect-square min-w-0 place-items-center disabled:!opacity-60">
            <span className={`block size-full rounded-full ${FILL[mark(date)]} ${date === today ? 'outline-2 outline-offset-1 outline-ink' : ''}`} />
          </button>
        ) : <span key={i} />)}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
        {([['training', 'Training'], ['active', 'Mobility / Aktiv'], ['both', 'Beides'], ['sick', 'Krank'], ['complete', 'Ruhe']] as const).map(([k, label]) => (
          <li key={k} className="flex items-center gap-1.5"><span className={`size-3 rounded-full ${FILL[k]}`} />{label}</li>
        ))}
      </ul>
    </section>
  );
}
