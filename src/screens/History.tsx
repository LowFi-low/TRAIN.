import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../state/store';
import { Button, Empty, Field, IconButton, PageTitle, Section, Segmented, Sheet, useConfirm } from '../ui/components';
import { LineChart } from '../ui/LineChart';
import { exerciseHistory, setText, sortedSessions, usage } from '../logic/exercises';
import { appliesOn, progress, versionFor } from '../logic/habits';
import { weekSummary, trackingStart } from '../logic/days';
import { ACTIVITY_TYPES, type Measurement, type Session } from '../logic/types';
import { addDays, fmt, fmtLong, isDateKey, weekStart } from '../logic/dates';
import { TYPE_LABEL } from '../logic/labels';
import { inputNum, num, parseNum, round2, uid } from '../logic/util';
import { SessionRow, sessionMeta } from './shared';
import type { FormRequest } from './SessionForm';

export type HistoryTab = 'activities' | 'exercises' | 'body' | 'weeks';
export interface HistoryView { tab: HistoryTab; exercise?: string }

export function History({ view, setView, log }: { view: HistoryView; setView: (v: HistoryView) => void; log: (r: FormRequest) => void }) {
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Verlauf" sub="Dein Fortschritt, wie du ihn eingetragen hast." />
      <Segmented label="Bereich" value={view.tab} onChange={(tab) => setView({ ...view, tab })} options={[['activities', 'Aktivitäten'], ['exercises', 'Übungen'], ['body', 'Gewicht'], ['weeks', 'Wochen']]} />
      <div className="mt-6">
        {view.tab === 'activities' && <Activities log={log} />}
        {view.tab === 'exercises' && <Exercises selected={view.exercise} select={(exercise) => setView({ tab: 'exercises', exercise })} log={log} />}
        {view.tab === 'body' && <Bodyweight />}
        {view.tab === 'weeks' && <Weeks />}
      </div>
    </div>
  );
}

function Activities({ log }: { log: (r: FormRequest) => void }) {
  const { data } = useStore();
  const none = { type: '', category: '', exercise: '', from: '', to: '' };
  const [f, setF] = useState(none);
  const [open, setOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(50);
  const list = sortedSessions(data).filter((s) =>
    (!f.type || s.type === f.type) && (!f.category || s.category === f.category) &&
    (!f.exercise || s.exercises?.some((e) => e.exerciseId === f.exercise)) &&
    (!f.from || s.date >= f.from) && (!f.to || s.date <= f.to));
  const filtered = JSON.stringify(f) !== JSON.stringify(none);
  const session = data.sessions.find((s) => s.id === open);
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Aktivität"><select className="field" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="">Alle</option>{ACTIVITY_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}</select></Field>
        <Field label="Kategorie"><select className="field" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}><option value="">Alle</option><option value="training">Training</option><option value="recovery">Aktive Erholung</option></select></Field>
        <Field label="Von"><input type="date" className="field" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></Field>
        <Field label="Bis"><input type="date" className="field" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></Field>
        <Field label="Übung" className="col-span-2"><select className="field" value={f.exercise} onChange={(e) => setF({ ...f, exercise: e.target.value })}><option value="">Alle</option>{data.exercises.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
      </div>
      <div className="mt-2 flex min-h-11 items-center justify-between text-[13px] text-muted">
        <span>{list.length} {list.length === 1 ? 'Eintrag' : 'Einträge'}</span>
        {filtered && <Button variant="ghost" onClick={() => setF(none)}>Filter löschen</Button>}
      </div>
      <div className="border-t border-line">
        {list.slice(0, limit).map((s) => <SessionRow key={s.id} s={s} showDate onClick={() => setOpen(s.id)} />)}
        {!list.length && <Empty>{data.sessions.length ? 'Keine Einträge passen zu diesen Filtern.' : 'Noch keine Aktivitäten. Sie erscheinen hier, sobald du sie einträgst.'}</Empty>}
        {list.length > limit && <Button className="mt-3 w-full" onClick={() => setLimit(limit + 50)}>Mehr anzeigen</Button>}
      </div>
      {session && <Detail session={session} onClose={() => setOpen(null)} onEdit={() => { setOpen(null); log({ session }); }} onDuplicate={() => { setOpen(null); log({ session, duplicate: true }); }} />}
    </>
  );
}

function Detail({ session: s, onClose, onEdit, onDuplicate }: { session: Session; onClose: () => void; onEdit: () => void; onDuplicate: () => void }) {
  const { data, update } = useStore();
  const confirm = useConfirm();
  return (
    <Sheet title={s.name || TYPE_LABEL[s.type]} onClose={onClose} footer={<>
      <Button variant="danger" onClick={() => confirm({ title: 'Eintrag löschen?', body: `Der Eintrag „${TYPE_LABEL[s.type]}“ vom ${fmt(s.date)} wird entfernt. Das lässt sich nicht rückgängig machen.`, confirm: 'Löschen', run: () => { update((d) => ({ ...d, sessions: d.sessions.filter((x) => x.id !== s.id) })); onClose(); } })}><Trash2 size={17} />Löschen</Button>
      <Button className="flex-1" onClick={onDuplicate}>Kopieren</Button>
      <Button variant="primary" className="flex-1" onClick={onEdit}>Bearbeiten</Button>
    </>}>
      <p className="text-[15px] font-medium">{fmtLong(s.date)}</p>
      <p className="text-[14px] text-muted">{s.category === 'training' ? 'Training' : 'Aktive Erholung'}{sessionMeta(s) && ` · ${sessionMeta(s)}`}</p>
      {s.exercises?.map((e) => (
        <div key={e.id} className="mt-4 border-t border-line pt-3">
          <p className="font-semibold">{data.exercises.find((x) => x.id === e.exerciseId)?.name}</p>
          {e.sets.map((t, i) => <p key={t.id} className="flex justify-between py-0.5 text-[14px]"><span className="text-muted">Satz {i + 1}</span><span>{setText(t)}</span></p>)}
        </div>
      ))}
      {s.notes && <p className="mt-4 whitespace-pre-wrap break-words border-t border-line pt-3 text-[14px]">{s.notes}</p>}
    </Sheet>
  );
}

function Exercises({ selected, select, log }: { selected?: string; select: (id: string) => void; log: (r: FormRequest) => void }) {
  const { data } = useStore();
  const [metric, setMetric] = useState<'top' | 'reps' | 'volume'>('top');
  const list = [...data.exercises].sort((a, b) => usage(data, b.id) - usage(data, a.id));
  const id = list.some((x) => x.id === selected) ? selected! : list[0]?.id;
  if (!id) return <Empty>Trage ein Krafttraining ein, um die Entwicklung je Übung zu sehen.</Empty>;
  const history = exerciseHistory(data, id);
  const weighted = history.some((h) => h.sets.some((s) => s.weight > 0));
  const m = weighted ? metric : 'reps';
  // one point per day, oldest first
  const byDay = new Map<string, { w: number; r: number }[]>();
  for (const h of [...history].reverse()) byDay.set(h.session.date, [...(byDay.get(h.session.date) ?? []), ...h.sets.map((s) => ({ w: s.weight, r: s.reps }))]);
  const points = [...byDay].map(([date, sets]) => ({ date, value: round2(m === 'top' ? Math.max(...sets.map((s) => s.w)) : m === 'reps' ? sets.reduce((a, s) => a + s.r, 0) : sets.reduce((a, s) => a + s.w * s.r, 0)) }));
  return (
    <>
      <select aria-label="Übung" className="field" value={id} onChange={(e) => select(e.target.value)}>{list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
      {!history.length ? <Empty>Für diese Übung gibt es noch keine Sätze.</Empty> : (
        <>
          {weighted && <div className="mt-4"><Segmented label="Diagrammwert" value={metric} onChange={setMetric} options={[['top', 'Max. Gewicht'], ['reps', 'Wdh. gesamt'], ['volume', 'Volumen']]} /></div>}
          <div className="mt-4"><LineChart key={id + m} points={points} unit={m === 'reps' ? 'Wdh.' : 'kg'} label={`Fortschritt ${list.find((x) => x.id === id)!.name}`} /></div>
          <Section title="Einheiten">
            {history.map(({ session, sets }) => (
              <button type="button" key={session.id} onClick={() => log({ session })} className="block w-full border-b border-line py-3 text-left">
                <span className="block text-[15px] font-medium">{fmtLong(session.date)}</span>
                <span className="block text-[13px] text-muted">{sets.map(setText).join(' · ')}</span>
              </button>
            ))}
          </Section>
        </>
      )}
    </>
  );
}

function Bodyweight() {
  const { data } = useStore();
  const [edit, setEdit] = useState<Measurement | 'new' | null>(null);
  const sorted = [...data.measurements].sort((a, b) => a.date.localeCompare(b.date));
  const current = sorted[sorted.length - 1]?.kg ?? data.startWeight;
  const diff = round2(data.targetWeight - current);
  const start = trackingStart(data);
  // The starting weight is shown as the starting point only, never as an invented measurement.
  const points = [...(!sorted.length || sorted[0].date > start ? [{ date: start, value: data.startWeight, note: 'Startgewicht' }] : []), ...sorted.map((m) => ({ date: m.date, value: m.kg }))];
  return (
    <>
      <dl className="grid grid-cols-3 divide-x divide-line text-center">
        {([['Aktuell', `${num(current)} kg`], ['Ziel', `${num(data.targetWeight)} kg`], ['Noch', diff === 0 ? 'Erreicht' : `${diff > 0 ? '+' : '−'}${num(Math.abs(diff))} kg`]]).map(([k, v]) => (
          <div key={k}><dd className="text-[19px] font-semibold">{v}</dd><dt className="text-[12px] text-muted">{k}</dt></div>
        ))}
      </dl>
      <div className="mt-6"><LineChart points={points} unit="kg" target={data.targetWeight} label="Körpergewicht im Verlauf" /></div>
      <Button variant="primary" className="mt-4 w-full" onClick={() => setEdit('new')}><Plus size={18} />Gewicht eintragen</Button>
      <Section title="Messungen">
        {[...sorted].reverse().map((m) => (
          <div key={m.id} className="flex min-h-13 items-center justify-between border-b border-line">
            <span className="text-[14px] text-muted">{fmtLong(m.date)}</span>
            <span className="flex items-center gap-1 text-[15px] font-medium">{num(m.kg)} kg<IconButton label={`Messung vom ${fmt(m.date)} bearbeiten`} onClick={() => setEdit(m)}><Pencil size={16} /></IconButton></span>
          </div>
        ))}
        {!sorted.length && <Empty>Noch keine Messungen. Bis dahin wird dein Startgewicht von {num(data.startWeight)} kg angezeigt.</Empty>}
      </Section>
      {edit && <WeightSheet m={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </>
  );
}

function WeightSheet({ m, onClose }: { m: Measurement | null; onClose: () => void }) {
  const { today, update } = useStore();
  const confirm = useConfirm();
  const [date, setDate] = useState(m?.date ?? today);
  const [kg, setKg] = useState(m ? inputNum(m.kg) : '');
  const [error, setError] = useState('');
  function save() {
    const n = parseNum(kg);
    if (n === null || n < 20 || n > 400) return setError('Gib ein Gewicht zwischen 20 und 400 kg ein.');
    if (!isDateKey(date) || date > today) return setError('Wähle heute oder ein früheres Datum.');
    // one measurement per day: a second entry replaces the first
    update((d) => ({ ...d, measurements: [...d.measurements.filter((x) => x.id !== m?.id && x.date !== date), { id: m?.id ?? uid(), date, kg: n }] }));
    onClose();
  }
  return (
    <Sheet title={m ? 'Messung bearbeiten' : 'Gewicht eintragen'} onClose={onClose} footer={<>
      {m && <Button variant="danger" onClick={() => confirm({ title: 'Messung löschen?', body: `${num(m.kg)} kg vom ${fmt(m.date)} entfernen?`, confirm: 'Löschen', run: () => { update((d) => ({ ...d, measurements: d.measurements.filter((x) => x.id !== m.id) })); onClose(); } })}><Trash2 size={17} />Löschen</Button>}
      <Button variant="primary" className="flex-1" onClick={save}>Speichern</Button>
    </>}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Gewicht, kg"><input className="field" autoFocus inputMode="decimal" value={kg} onChange={(e) => { setKg(e.target.value); setError(''); }} onKeyDown={(e) => e.key === 'Enter' && save()} /></Field>
        <Field label="Datum"><input type="date" className="field" value={date} max={today} onChange={(e) => { setDate(e.target.value); setError(''); }} /></Field>
      </div>
      <p className="mt-2 text-[12px] text-muted">Eine Messung pro Tag. Erneutes Speichern ersetzt sie.</p>
      {error && <p role="alert" className="mt-2 text-[14px] text-danger">{error}</p>}
    </Sheet>
  );
}

function Weeks() {
  const { data, today } = useStore();
  const [count, setCount] = useState(8);
  const first = weekStart([trackingStart(data), ...data.records.map((r) => r.date)].sort()[0]);
  const weeks: string[] = [];
  for (let w = weekStart(today); w >= first; w = addDays(w, -7)) weeks.push(w);
  return (
    <>
      {weeks.slice(0, count).map((w) => <Week key={w} start={w} />)}
      {weeks.length > count && <Button className="mt-4 w-full" onClick={() => setCount(count + 8)}>Frühere Wochen anzeigen</Button>}
    </>
  );
}
function Week({ start }: { start: string }) {
  const { data, today } = useStore();
  const [open, setOpen] = useState(start === weekStart(today));
  const s = weekSummary(data, start, today);
  const end = addDays(start, 6);
  const last = end > today ? today : end;
  const rows = data.habits.map((h) => {
    const days = s.days.map((d) => d.date).filter((d) => d <= today && appliesOn(data, h, d));
    if (!days.length) return null;
    if (versionFor(h, last).frequency === 'weekly') {
      const p = progress(data, h, last);
      return [h.name, `${num(p.value)} / ${num(p.target)} ${p.v.unit}`] as const;
    }
    const all = days.map((d) => progress(data, h, d));
    const done = all.filter((p) => p.done).length;
    const avg = round2(all.reduce((a, p) => a + p.value, 0) / all.length);
    return [h.name, `${done} von ${all.length} Tagen${all[0].v.kind === 'number' ? ` · Ø ${num(Math.round(avg * 10) / 10)} ${all[all.length - 1].v.unit}` : ''}`] as const;
  }).filter((r) => r !== null);
  return (
    <div className="border-b border-line">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-14 w-full items-center justify-between text-left">
        <span className="text-[15px] font-medium">{fmt(start)} – {fmt(end)}</span>
        <span className="text-[13px] text-muted">{s.done} / {s.target} Trainingstage</span>
      </button>
      {open && (
        <div className="pb-4">
          <p className="mb-2 text-[13px] text-muted">{s.active} × aktive Ruhe · {s.complete} × komplette Ruhe{s.sick ? ` · ${s.sick} × krank` : ''}</p>
          {rows.map(([name, value]) => <p key={name} className="flex justify-between gap-3 py-1 text-[14px]"><span className="truncate">{name}</span><span className="shrink-0 text-muted">{value}</span></p>)}
        </div>
      )}
    </div>
  );
}
