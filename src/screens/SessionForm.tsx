import { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../state/store';
import { Button, Field, IconButton, Segmented, Sheet, useConfirm } from '../ui/components';
import { ACTIVITY_TYPES, type ActivityType, type Category, type Intensity, type Session } from '../logic/types';
import { canChooseCategory, categoryFor, defaultCategory } from '../logic/days';
import { previousPerformance, setText, usage } from '../logic/exercises';
import { fmt, isDateKey } from '../logic/dates';
import { INTENSITY_LABEL, TYPE_LABEL } from '../logic/labels';
import { inputNum, num, parseNum, uid } from '../logic/util';

interface SetDraft { id: string; reps: string; weight: string }
interface ExDraft { id: string; name: string; sets: SetDraft[] }
interface Draft {
  id: string; createdAt: number; date: string; type: ActivityType; category: Category;
  name: string; duration: string; distance: string; intensity: Intensity | ''; notes: string; exercises: ExDraft[];
}
export interface FormRequest { session?: Session; duplicate?: boolean; date?: string; type?: ActivityType; resume?: boolean }

const DRAFT_KEY = 'train.draft.v1';
export const hasDraft = () => { try { return !!localStorage.getItem(DRAFT_KEY); } catch { return false; } };
export const clearDraft = () => { try { localStorage.removeItem(DRAFT_KEY); } catch { /* storage unavailable */ } };
const newSet = (from?: SetDraft): SetDraft => ({ id: uid(), reps: from?.reps ?? '', weight: from?.weight ?? '' });
const str = (n?: number) => (n === undefined ? '' : inputNum(n));

export function SessionForm({ request, onClose }: { request: FormRequest; onClose: () => void }) {
  const { data, today, update } = useStore();
  const confirm = useConfirm();
  const [error, setError] = useState('');
  const [newName, setNewName] = useState('');
  const editing = !!request.session && !request.duplicate;

  const [initial] = useState<Draft>(() => {
    if (request.resume) { try { const d = JSON.parse(localStorage.getItem(DRAFT_KEY)!); if (d?.exercises) return d; } catch { /* start clean */ } }
    const s = request.session, type = s?.type ?? request.type ?? 'Strength Training';
    return {
      id: editing ? s!.id : uid(), createdAt: editing ? s!.createdAt : Date.now(),
      date: editing ? s!.date : request.date ?? today, type, category: s?.category ?? defaultCategory(type),
      name: s?.name ?? '', duration: str(s?.duration), distance: str(s?.distance), intensity: s?.intensity ?? '',
      notes: request.duplicate ? '' : s?.notes ?? '',
      exercises: (s?.exercises ?? []).map((e) => ({ id: uid(), name: data.exercises.find((x) => x.id === e.exerciseId)?.name ?? '', sets: e.sets.map((t) => ({ id: uid(), reps: str(t.reps), weight: str(t.weight) })) })),
    };
  });
  const [d, setD] = useState(initial);
  const patch = (p: Partial<Draft>) => { setD((x) => ({ ...x, ...p })); setError(''); };
  const patchEx = (id: string, fn: (e: ExDraft) => ExDraft) => patch({ exercises: d.exercises.map((e) => (e.id === id ? fn(e) : e)) });

  // A half-logged new workout survives a reload or the phone closing the app.
  useEffect(() => {
    if (editing || d === initial) return;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch { /* draft is a convenience only */ }
  }, [d, initial, editing]);

  const strength = d.type === 'Strength Training' || d.type === 'Calisthenics';
  const recovery = categoryFor(d.type, d.category) === 'recovery';
  const known = (name: string) => data.exercises.find((x) => x.name.toLowerCase() === name.trim().toLowerCase());
  const suggestions = [...data.exercises].sort((a, b) => usage(data, b.id) - usage(data, a.id))
    .filter((x) => !d.exercises.some((e) => e.name.toLowerCase() === x.name.toLowerCase()));

  const addExercise = (name: string) => {
    const n = name.trim().replace(/\s+/g, ' ');
    if (!n) return;
    patch({ exercises: [...d.exercises, { id: uid(), name: known(n)?.name ?? n, sets: [newSet()] }] });
    setNewName('');
  };

  function save() {
    if (!isDateKey(d.date)) return setError('Wähle ein Datum.');
    if (d.date > today) return setError('Das Datum liegt in der Zukunft. Trage Aktivitäten ein, wenn sie stattgefunden haben.');
    const duration = d.duration.trim() ? parseNum(d.duration) : undefined;
    const distance = d.distance.trim() ? parseNum(d.distance) : undefined;
    if (duration === null || (duration !== undefined && (duration <= 0 || duration > 1440))) return setError('Die Dauer muss zwischen 1 und 1440 Minuten liegen.');
    if (distance === null || (distance !== undefined && distance < 0)) return setError('Die Distanz muss eine positive Zahl sein.');
    if (!strength && duration === undefined) return setError('Gib die Dauer in Minuten ein.');
    const parsed: { name: string; sets: { id: string; reps: number; weight: number }[] }[] = [];
    if (strength) for (const e of d.exercises) {
      const sets = [];
      for (const [i, t] of e.sets.entries()) {
        if (!t.reps.trim() && !t.weight.trim()) continue;
        const reps = parseNum(t.reps), weight = t.weight.trim() ? parseNum(t.weight) : 0;
        if (reps === null || !Number.isInteger(reps) || reps <= 0) return setError(`${e.name}, Satz ${i + 1}: Gib ganze Wiederholungen ein.`);
        if (weight === null || weight < 0) return setError(`${e.name}, Satz ${i + 1}: Das Gewicht muss mindestens 0 sein.`);
        sets.push({ id: t.id, reps, weight });
      }
      if (!sets.length) return setError(`${e.name}: Trage mindestens einen Satz ein oder entferne die Übung.`);
      parsed.push({ name: e.name, sets });
    }
    update((data) => {
      const library = [...data.exercises];
      const exercises = parsed.map((e) => {
        let x = library.find((l) => l.name.toLowerCase() === e.name.toLowerCase());
        if (!x) { x = { id: uid(), name: e.name }; library.push(x); }
        return { id: uid(), exerciseId: x.id, sets: e.sets };
      });
      const session: Session = {
        id: d.id, createdAt: d.createdAt, date: d.date, type: d.type, category: categoryFor(d.type, d.category),
        ...(d.name.trim() && { name: d.name.trim() }), ...(duration !== undefined && { duration }),
        ...(!strength && !recovery && distance !== undefined && { distance }),
        ...(!strength && !recovery && d.intensity && { intensity: d.intensity }),
        ...(d.notes.trim() && { notes: d.notes.trim() }), ...(exercises.length && { exercises }),
      };
      return {
        ...data, exercises: library,
        sessions: [...data.sessions.filter((s) => s.id !== d.id), session],
        restMarks: data.restMarks.filter((k) => k !== d.date),
      };
    });
    if (!editing) clearDraft();
    onClose();
  }

  const remove = () => confirm({
    title: 'Eintrag löschen?', body: `Der Eintrag „${TYPE_LABEL[d.type]}“ vom ${fmt(d.date)} wird entfernt. Das lässt sich nicht rückgängig machen.`, confirm: 'Löschen',
    run: () => { update((x) => ({ ...x, sessions: x.sessions.filter((s) => s.id !== d.id) })); onClose(); },
  });
  const close = () => {
    if (d === initial) return onClose();
    confirm({ title: 'Änderungen verwerfen?', body: 'Deine Eingaben wurden noch nicht gespeichert.', confirm: 'Verwerfen', run: () => { if (!editing) clearDraft(); onClose(); } });
  };

  return (
    <Sheet title={editing ? 'Eintrag bearbeiten' : 'Aktivität eintragen'} onClose={close} footer={<>
      {editing && <Button variant="danger" onClick={remove}><Trash2 size={17} />Löschen</Button>}
      <Button variant="primary" className="flex-1" onClick={save}>Speichern</Button>
    </>}>
      <div className="grid grid-cols-[1.25fr_1fr] gap-3">
        <Field label="Aktivität">
          <select className="field" value={d.type} onChange={(e) => { const type = e.target.value as ActivityType; patch({ type, category: defaultCategory(type) }); }}>
            {ACTIVITY_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
          </select>
        </Field>
        <Field label="Datum"><input type="date" className="field" value={d.date} max={today} onChange={(e) => patch({ date: e.target.value })} /></Field>
      </div>

      <div className="mt-3">
        {canChooseCategory(d.type)
          ? <Segmented label="Tagestyp" value={d.category} onChange={(category) => patch({ category })} options={[['training', 'Zählt als Training'], ['recovery', 'Aktive Erholung']]} />
          : <p className="text-[13px] text-muted">{recovery ? 'Zählt als aktiver Restday, nicht für dein Trainingsziel.' : 'Zählt als Trainingstag.'}</p>}
      </div>

      {strength && <Field label="Name des Workouts (optional)" className="mt-4"><input className="field" value={d.name} maxLength={60} placeholder="z. B. Beine" onChange={(e) => patch({ name: e.target.value })} /></Field>}

      {strength && d.exercises.map((e) => {
        const ex = known(e.name);
        const prev = ex && previousPerformance(data, ex.id, d.date, d.createdAt, d.id);
        return (
          <fieldset key={e.id} className="mt-5 min-w-0 border-t border-line pt-3">
            <div className="flex items-center justify-between gap-2">
              <legend className="float-left min-w-0 truncate text-[16px] font-semibold">{e.name}</legend>
              <IconButton label={`${e.name} entfernen`} onClick={() => patch({ exercises: d.exercises.filter((x) => x.id !== e.id) })}><Trash2 size={17} /></IconButton>
            </div>
            {prev ? (
              <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-tile px-3 py-1">
                <p className="min-w-0 py-1 text-[13px] text-muted">Zuletzt, {fmt(prev.session.date)}: <span className="text-ink">{prev.sets.map(setText).join(' · ')}</span></p>
                <Button variant="ghost" className="!px-2 !text-[13px]" onClick={() => patchEx(e.id, (x) => ({ ...x, sets: prev.sets.map((t) => ({ id: uid(), reps: String(t.reps), weight: inputNum(t.weight) })) }))}>Übernehmen</Button>
              </div>
            ) : <p className="mb-2 text-[13px] text-muted">Noch keine früheren Sätze für diese Übung.</p>}
            {e.sets.map((t, i) => {
              const set = (p: Partial<SetDraft>) => patchEx(e.id, (x) => ({ ...x, sets: x.sets.map((s) => (s.id === t.id ? { ...s, ...p } : s)) }));
              const hint = prev?.sets[i];
              return (
                <div key={t.id} className="mb-2 grid grid-cols-[2.5rem_1fr_1fr_2.75rem] items-center gap-2">
                  <span className="text-[13px] text-muted">Satz {i + 1}</span>
                  <input className="field" inputMode="numeric" aria-label={`${e.name} Satz ${i + 1} Wiederholungen`} placeholder={hint ? `${hint.reps} Wdh.` : 'Wdh.'} value={t.reps} onChange={(v) => set({ reps: v.target.value })} />
                  <input className="field" inputMode="decimal" aria-label={`${e.name} Satz ${i + 1} Gewicht in kg`} placeholder={hint ? `${num(hint.weight)} kg` : 'kg'} value={t.weight} onChange={(v) => set({ weight: v.target.value })} />
                  <IconButton label={`Satz ${i + 1} entfernen`} disabled={e.sets.length === 1} onClick={() => patchEx(e.id, (x) => ({ ...x, sets: x.sets.filter((s) => s.id !== t.id) }))}><X size={17} /></IconButton>
                </div>
              );
            })}
            <Button variant="ghost" className="!px-1" onClick={() => patchEx(e.id, (x) => ({ ...x, sets: [...x.sets, newSet(x.sets[x.sets.length - 1])] }))}><Plus size={17} />Satz</Button>
          </fieldset>
        );
      })}

      {strength && (
        <div className="mt-5 border-t border-line pt-4">
          <div className="flex gap-2">
            <input className="field" aria-label="Name der Übung" placeholder="Name der Übung" value={newName} maxLength={60}
              onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addExercise(newName); } }} />
            <Button onClick={() => addExercise(newName)} disabled={!newName.trim()}><Plus size={17} />Hinzufügen</Button>
          </div>
          {suggestions.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {suggestions.filter((x) => x.name.toLowerCase().includes(newName.trim().toLowerCase())).slice(0, 8).map((x) =>
                <button key={x.id} type="button" onClick={() => addExercise(x.name)} className="min-h-10 rounded-full border border-line bg-white px-3 text-[13px]">{x.name}</button>)}
            </div>
          )}
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Field label={strength ? 'Dauer, Min. (optional)' : 'Dauer, Min.'}><input className="field" inputMode="decimal" value={d.duration} onChange={(e) => patch({ duration: e.target.value })} /></Field>
        {!strength && !recovery && <Field label="Distanz, km (optional)"><input className="field" inputMode="decimal" value={d.distance} onChange={(e) => patch({ distance: e.target.value })} /></Field>}
      </div>
      {!strength && !recovery && (
        <div className="mt-3"><span className="mb-1 block text-[13px] text-muted">Intensität (optional)</span>
          <Segmented label="Intensität" options={(['Low', 'Medium', 'High'] as const).map((v) => [v, INTENSITY_LABEL[v]] as [Intensity, string])} value={d.intensity} onChange={(v) => patch({ intensity: d.intensity === v ? '' : v })} />
        </div>
      )}
      <Field label="Notizen (optional)" className="mt-3"><textarea className="field" rows={2} value={d.notes} maxLength={1000} onChange={(e) => patch({ notes: e.target.value })} /></Field>
      {error && <p role="alert" className="mt-3 text-[14px] text-danger">{error}</p>}
    </Sheet>
  );
}
