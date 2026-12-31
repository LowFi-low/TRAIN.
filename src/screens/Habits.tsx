import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../state/store';
import { Button, Empty, Field, IconButton, PageTitle, Section, Segmented, Sheet, useConfirm } from '../ui/components';
import { appliesOn, isActive, progress, versionAt, withVersion } from '../logic/habits';
import type { Frequency, Habit, HabitKind, HabitVersion, Measure } from '../logic/types';
import { addDays, fmt, fmtLong, fromKey, toKey, weekDays, weekStart } from '../logic/dates';
import { inputNum, num, parseNum, uid } from '../logic/util';
import { HabitRow } from './shared';

export function Habits() {
  const { data, today } = useStore();
  const [date, setDate] = useState<string | null>(null);
  const [edit, setEdit] = useState<Habit | 'new' | null>(null);
  const day = date ?? today;
  const shown = data.habits.filter((h) => appliesOn(data, h, day) || (day === today && isActive(h)));
  const inactive = data.habits.filter((h) => !isActive(h));
  const group = (f: Frequency) => shown.filter((h) => progress(data, h, day).v.frequency === f);
  return (
    <>
      <PageTitle title="Gewohnheiten" sub="Beständigkeit, Tag für Tag." action={<Button variant="primary" onClick={() => setEdit('new')}><Plus size={18} />Neu</Button>} />
      <div className="grid grid-cols-1 gap-x-12 lg:grid-cols-2">
        <div>
          <div className="flex items-center justify-between">
            <IconButton label="Vorheriger Tag" onClick={() => setDate(addDays(day, -1))}><ChevronLeft size={20} /></IconButton>
            <p className="text-[15px] font-medium">{day === today ? 'Heute' : fmtLong(day)}</p>
            <IconButton label="Nächster Tag" disabled={day >= today} onClick={() => setDate(addDays(day, 1) >= today ? null : addDays(day, 1))}><ChevronRight size={20} /></IconButton>
          </div>
          {(['daily', 'weekly'] as const).map((f) => (
            <Section key={f} title={f === 'daily' ? 'Täglich' : `Woche ab ${fmt(weekStart(day))}`}>
              {group(f).length ? group(f).map((h) => <HabitRow key={h.id} habit={h} date={day} onEdit={() => setEdit(h)} />) : <Empty>Keine {f === 'daily' ? 'täglichen' : 'wöchentlichen'} Gewohnheiten.</Empty>}
            </Section>
          ))}
          <p className="mt-3 text-[13px] text-muted">Tippe auf einen Namen zum Bearbeiten.</p>
        </div>
        <div className="mt-9 lg:mt-0">
          <Calendar selected={day} onSelect={(d) => setDate(d === today ? null : d)} />
          {inactive.length > 0 && (
            <Section title="Inaktiv">
              {inactive.map((h) => <button key={h.id} type="button" onClick={() => setEdit(h)} className="flex min-h-12 w-full items-center justify-between border-b border-line text-left text-[15px]"><span className="truncate">{h.name}</span><span className="text-[13px] text-muted">Verlauf bleibt</span></button>)}
            </Section>
          )}
        </div>
      </div>
      {edit && <HabitForm habit={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </>
  );
}

export function Calendar({ selected, onSelect }: { selected: string; onSelect: (d: string) => void }) {
  const { data, today } = useStore();
  const [month, setMonth] = useState(() => selected.slice(0, 8) + '01');
  const [filter, setFilter] = useState('');
  const shift = (n: number) => { const d = fromKey(month); d.setMonth(d.getMonth() + n); setMonth(toKey(d)); };
  const cells: (string | null)[] = Array((fromKey(month).getDay() + 6) % 7).fill(null);
  for (let k = month; k.slice(0, 7) === month.slice(0, 7); k = addDays(k, 1)) cells.push(k);
  const habit = data.habits.find((h) => h.id === filter);

  const share = (date: string): number | null => {
    if (date > today) return null;
    if (habit) return appliesOn(data, habit, date) ? progress(data, habit, date).ratio : null;
    const list = data.habits.filter((h) => appliesOn(data, h, date) && progress(data, h, date).v.frequency === 'daily');
    return list.length ? list.filter((h) => progress(data, h, date).done).length / list.length : null;
  };
  return (
    <Section title="Kalender">
      <select aria-label="Gewohnheit im Kalender" className="field mt-3" value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="">Alle täglichen Gewohnheiten</option>
        {data.habits.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
      </select>
      <div className="mt-2 flex items-center justify-between">
        <IconButton label="Vorheriger Monat" onClick={() => shift(-1)}><ChevronLeft size={20} /></IconButton>
        <p className="text-[15px] font-medium">{fmt(month, { month: 'long', year: 'numeric' })}</p>
        <IconButton label="Nächster Monat" disabled={month.slice(0, 7) >= today.slice(0, 7)} onClick={() => shift(1)}><ChevronRight size={20} /></IconButton>
      </div>
      <div className="grid grid-cols-7 text-center">
        {weekDays(today).map((d) => <span key={d} className="pb-1 text-[11px] text-muted">{fmt(d, { weekday: 'narrow' })}</span>)}
        {cells.map((date, i) => {
          if (!date) return <span key={i} />;
          const s = share(date);
          return (
            <button key={date} type="button" disabled={date > today} onClick={() => onSelect(date)} aria-pressed={date === selected}
              aria-label={`${fmtLong(date)}${s === null ? '' : `: ${Math.round(s * 100)} % erledigt`}`}
              className={`flex h-11 flex-col items-center justify-center gap-1 rounded-xl text-[13px] ${date === selected ? 'bg-tile font-semibold' : ''}`}>
              {Number(date.slice(8))}
              <span className={`size-1.5 rounded-full ${s === null || s === 0 ? '' : s >= 1 ? 'bg-sage' : 'border border-sage'}`} />
            </button>
          );
        })}
      </div>
      <p className="mt-2 flex gap-4 text-[12px] text-muted">
        <span className="flex items-center gap-1.5"><i className="size-1.5 rounded-full bg-sage" />Erledigt</span>
        <span className="flex items-center gap-1.5"><i className="size-1.5 rounded-full border border-sage" />Teilweise</span>
      </p>
    </Section>
  );
}

export function HabitForm({ habit, onClose }: { habit: Habit | null; onClose: () => void }) {
  const { data, today, update } = useStore();
  const confirm = useConfirm();
  const v = habit ? versionAt(habit, today) : null;
  const [f, setF] = useState({
    name: habit?.name ?? '', description: habit?.description ?? '', category: habit?.category ?? '',
    frequency: (v?.frequency ?? 'daily') as Frequency, kind: (v?.kind ?? 'number') as HabitKind,
    target: v ? inputNum(v.target) : '', unit: v?.unit ?? '', active: v?.active ?? true,
    measure: (v?.measure ?? 'sessions') as Measure, countsAsRecovery: habit?.countsAsRecovery ?? false,
  });
  const [error, setError] = useState('');
  const set = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setError(''); };
  const categories = [...new Set(['Ernährung', 'Bewegung', 'Erholung', 'Training', 'Körper', 'Kopf', ...data.habits.map((h) => h.category)])].filter(Boolean);

  function save() {
    const name = f.name.trim();
    if (!name) return setError('Gib der Gewohnheit einen Namen.');
    const usesTarget = f.kind === 'number' || f.frequency === 'weekly';
    const target = usesTarget ? parseNum(f.target) : 1;
    if (target === null || target <= 0) return setError('Gib ein Ziel größer als 0 ein.');
    const version: HabitVersion = { from: today, frequency: f.frequency, kind: f.kind, target, unit: f.kind === 'number' ? f.unit.trim() : '', active: f.active, measure: f.measure };
    const base = { name, description: f.description.trim(), category: f.category.trim() || 'Allgemein', countsAsRecovery: f.countsAsRecovery };
    update((d) => ({
      ...d,
      habits: habit
        ? d.habits.map((h) => (h.id === habit.id ? withVersion({ ...h, ...base }, version) : h))
        : [...d.habits, { id: uid(), createdAt: today, ...base, versions: [version] }],
    }));
    onClose();
  }
  const remove = () => confirm({
    title: 'Gewohnheit und Verlauf löschen?', body: `„${habit!.name}“ und alle Einträge dazu werden entfernt. Soll der Verlauf bleiben, setze sie stattdessen auf inaktiv.`, confirm: 'Löschen',
    run: () => {
      update((d) => ({
        ...d, habits: d.habits.filter((h) => h.id !== habit!.id), records: d.records.filter((r) => r.habitId !== habit!.id),
        mappings: d.mappings.map((m) => ({ ...m, map: Object.fromEntries(Object.entries(m.map).filter(([, id]) => id !== habit!.id)) })),
      }));
      onClose();
    },
  });

  return (
    <Sheet title={habit ? 'Gewohnheit bearbeiten' : 'Neue Gewohnheit'} onClose={onClose} footer={<>
      {habit && <Button variant="danger" onClick={remove}><Trash2 size={17} />Löschen</Button>}
      <Button variant="primary" className="flex-1" onClick={save}>Speichern</Button>
    </>}>
      <Field label="Name"><input className="field" value={f.name} maxLength={50} onChange={(e) => set({ name: e.target.value })} /></Field>
      <Field label="Beschreibung (optional)" className="mt-3"><input className="field" value={f.description} maxLength={200} onChange={(e) => set({ description: e.target.value })} /></Field>
      <Field label="Kategorie" className="mt-3"><input className="field" list="habit-categories" value={f.category} maxLength={30} onChange={(e) => set({ category: e.target.value })} /></Field>
      <datalist id="habit-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
      <div className="mt-4"><Segmented label="Häufigkeit" value={f.frequency} onChange={(frequency) => set({ frequency })} options={[['daily', 'Täglich'], ['weekly', 'Wöchentlich']]} /></div>
      <div className="mt-2"><Segmented label="Art" value={f.kind} onChange={(kind) => set({ kind })} options={[['number', 'Zahl'], ['check', 'Abhaken']]} /></div>
      {(f.kind === 'number' || f.frequency === 'weekly') && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Field label={f.kind === 'check' ? 'Mal pro Woche' : 'Ziel'}><input className="field" inputMode="decimal" value={f.target} onChange={(e) => set({ target: e.target.value })} /></Field>
          {f.kind === 'number' && <Field label="Einheit (optional)"><input className="field" value={f.unit} maxLength={16} placeholder="g, Liter, Min." onChange={(e) => set({ unit: e.target.value })} /></Field>}
        </div>
      )}
      <Field label="Verknüpfte Aktivitäten zählen" className="mt-3">
        <select className="field" value={f.measure} onChange={(e) => set({ measure: e.target.value as Measure })}>
          <option value="sessions">1 pro Einheit</option><option value="minutes">Ihre Dauer in Minuten</option><option value="km">Ihre Distanz in km</option>
        </select>
      </Field>
      <p className="mt-1 text-[12px] text-muted">Welche Aktivitäten verknüpft sind, legst du in den Einstellungen fest.</p>
      <Toggle label="Zählt als aktive Erholung" hint="Ein Tag mit Fortschritt hier ist ein aktiver Restday." checked={f.countsAsRecovery} onChange={(countsAsRecovery) => set({ countsAsRecovery })} />
      <Toggle label="Aktiv" hint="Inaktive sind ausgeblendet, ihr Verlauf bleibt." checked={f.active} onChange={(active) => set({ active })} />
      {habit && <p className="mt-3 text-[12px] text-muted">Änderungen an Ziel, Einheit oder Häufigkeit gelten ab heute{v && v.kind === 'number' ? ` (aktuell ${num(v.target)} ${v.unit})` : ''}. Frühere Tage bleiben unverändert.</p>}
      {error && <p role="alert" className="mt-3 text-[14px] text-danger">{error}</p>}
    </Sheet>
  );
}
const Toggle = ({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <label className="mt-3 flex min-h-11 items-center gap-3">
    <input type="checkbox" className="size-5 shrink-0 accent-sage" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span><span className="block text-[15px]">{label}</span><span className="block text-[12px] text-muted">{hint}</span></span>
  </label>
);
