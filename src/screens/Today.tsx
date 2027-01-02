import { ChevronRight, Moon, Plus, Sunrise } from 'lucide-react';
import { useStore } from '../state/store';
import { Diary } from './Diary';
import { Timeline } from './Timeline';
import { DateHero, DotLegend, MonthDots } from './MonthDots';
import { Bar, Button, Empty, Section, Sheet, Tile } from '../ui/components';
import { classifier, dayMarker, MARK_LABEL, restStatus, setDayMark, weekSummary } from '../logic/days';
import { isActive, progress } from '../logic/habits';
import { addDays, fmtLong } from '../logic/dates';
import { useEffect, useState } from 'react';
import { GoalLine, HabitRow, SessionRow, WeekStrip, DOT } from './shared';
import { clearDraft, hasDraft, type FormRequest } from './SessionForm';

const MESSAGES = ['Kleine Schritte, immer wieder.', 'Beständigkeit vor Intensität.', 'Mach, was heute gut geht.', 'Erholung gehört dazu.', 'Stetig reicht.', 'Eine gute Entscheidung nach der anderen.', 'Ruhig aufbauen, dranbleiben.'];

export function Today({ log }: { log: (r: FormRequest) => void }) {
  const { data, today, update } = useStore();
  const [day, setDay] = useState<string | null>(null);
  const [draft, setDraft] = useState(hasDraft);
  useEffect(() => { const on = () => setDraft(hasDraft()); addEventListener('train:form-closed', on); return () => removeEventListener('train:form-closed', on); }, []);
  const rest = restStatus(data, today);
  const w = weekSummary(data, today, today);
  const todays = data.sessions.filter((s) => s.date === today);
  const type = classifier(data, today)(today);
  const habits = data.habits.filter(isActive);
  const daily = habits.filter((h) => progress(data, h, today).v.frequency === 'daily');
  const weekly = habits.filter((h) => progress(data, h, today).v.frequency === 'weekly');
  const overall = daily.reduce((a, h) => a + progress(data, h, today).ratio, 0) / (daily.length || 1);
  const done = daily.filter((h) => progress(data, h, today).done).length;
  const message = MESSAGES[Math.floor(Date.parse(today) / 86400000) % MESSAGES.length];
  const marked = data.restMarks.includes(today);
  const sick = (data.sickDays ?? []).includes(today);

  return (
    <>
      <DateHero message={message} />
      <div className="mb-8 max-w-xl">
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <MonthDots onDay={setDay} />
            <div className="mt-3"><DotLegend /></div>
          </div>
          <Diary date={today} />
        </div>
      </div>

      {rest.remind && (
        <div role="status" className="mb-8 flex gap-3 rounded-2xl border border-sage/35 bg-sage/8 p-4">
          <Sunrise size={22} className="mt-0.5 shrink-0 text-sage" strokeWidth={1.75} />
          <div>
            <p className="font-semibold">Zeit, dich zu bewegen.</p>
            <p className="mt-1 text-[14px] leading-relaxed">Du hattest {rest.before === 2 ? 'zwei' : rest.before} Ruhetage in Folge. Vielleicht passt heute etwas Bewegung.</p>
          </div>
        </div>
      )}

      <Timeline />

      <div className="grid grid-cols-1 gap-x-12 lg:grid-cols-2">
        <div>
          <Section title="Heute">
            {todays.map((s) => <SessionRow key={s.id} s={s} onClick={() => log({ session: s })} />)}
            {!todays.length && (
              <div className="flex items-center gap-3 border-b border-line py-3">
                <Tile><Moon size={19} strokeWidth={1.75} /></Tile>
                <p className="text-[15px]">{type === 'sick' ? 'Krank – gute Besserung' : type === 'complete' ? 'Kompletter Restday' : type === 'active' ? 'Aktiver Restday (aus deinen Gewohnheiten)' : <span className="text-muted">Noch nichts eingetragen</span>}</p>
              </div>
            )}
            {draft && (
              <div className="flex flex-wrap items-center gap-2 pt-3 text-[14px]">
                <span className="mr-auto text-muted">Du hast einen ungespeicherten Eintrag.</span>
                <Button variant="ghost" onClick={() => { log({ resume: true }); }}>Fortsetzen</Button>
                <Button variant="ghost" className="!text-muted" onClick={() => { clearDraft(); setDraft(false); }}>Verwerfen</Button>
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-3">
              <Button variant="primary" className="flex-1" onClick={() => log({})}><Plus size={18} />Eintragen</Button>
              {!todays.length && !sick && (marked
                ? <Button className="flex-1" onClick={() => update((d) => setDayMark(d, today, null))}>Ruhetag aufheben</Button>
                : type !== 'active' && <Button className="flex-1" onClick={() => update((d) => setDayMark(d, today, 'rest'))}>Ruhetag markieren</Button>)}
              {type !== 'training' && <Button className="flex-1" aria-pressed={sick} onClick={() => update((d) => setDayMark(d, today, sick ? null : 'sick'))}><span className="size-3 rounded-full bg-sick" />{sick ? 'Wieder gesund' : 'Krank'}</Button>}
            </div>
          </Section>

          <Section title="Diese Woche">
            <WeekStrip date={today} onDay={setDay} />
            <GoalLine date={today} />
            <dl className="mt-4 grid grid-cols-3 divide-x divide-line text-center">
              {([['Aktive Ruhe', w.active, 'active'], ['Komplette Ruhe', w.complete, 'complete'], ['Ruhe in Folge', rest.consecutive, null]] as const).map(([label, n, t]) => (
                <div key={label}>
                  <dd className="text-[19px] font-semibold">{n}</dd>
                  <dt className="flex items-center justify-center gap-1.5 text-[12px] text-muted">{t && <span className={`size-2 rounded-full ${DOT[t]}`} />}{label}</dt>
                </div>
              ))}
            </dl>
          </Section>
        </div>

        <div className="mt-9 lg:mt-0">
          <Section title="Tägliche Gewohnheiten" action={<span className="text-[13px] text-muted">{done} von {daily.length}</span>}>
            {daily.length ? <><div className="pt-3"><Bar ratio={overall} label="Tagesfortschritt" /></div>{daily.map((h) => <HabitRow key={h.id} habit={h} date={today} />)}</> : <Empty>Noch keine täglichen Gewohnheiten. Lege unter „Gewohnheiten“ eine an.</Empty>}
          </Section>
          {weekly.length > 0 && <Section title="Wochenziele">{weekly.map((h) => <HabitRow key={h.id} habit={h} date={today} />)}</Section>}
        </div>
      </div>

      {day && <DaySheet date={day} onClose={() => setDay(null)} log={(r) => { setDay(null); log(r); }} />}
    </>
  );
}

export function DaySheet({ date, onClose, log }: { date: string; onClose: () => void; log: (r: FormRequest) => void }) {
  const { data, today, update } = useStore();
  const acts = data.sessions.filter((s) => s.date === date);
  const type = classifier(data, today)(date);
  const marked = data.restMarks.includes(date);
  const sick = (data.sickDays ?? []).includes(date);
  return (
    <Sheet title={fmtLong(date)} onClose={onClose} footer={<Button variant="primary" className="flex-1" onClick={() => log({ date })}><Plus size={18} />Eintragen</Button>}>
      {date < today && <div className="mb-4 flex h-48 flex-col"><Diary date={date} /></div>}
      <p className="text-[14px] text-muted">{MARK_LABEL[dayMarker(data, today)(date)]}</p>
      {acts.map((s) => <SessionRow key={s.id} s={s} onClick={() => log({ session: s })} />)}
      {!acts.length && date < addDays(today, 1) && type !== 'active' && !sick && (marked
        ? <Button className="mt-3" onClick={() => update((d) => setDayMark(d, date, null))}>Ruhetag aufheben</Button>
        : type !== 'complete' && <Button className="mt-3" onClick={() => update((d) => setDayMark(d, date, 'rest'))}>Als kompletten Restday markieren</Button>)}
      {date <= today && type !== 'training' && <Button className="mt-3 w-full" aria-pressed={sick} onClick={() => update((d) => setDayMark(d, date, sick ? null : 'sick'))}><span className="size-3 rounded-full bg-sick" />{sick ? 'Krank aufheben' : 'Als krank markieren'}</Button>}
    </Sheet>
  );
}
