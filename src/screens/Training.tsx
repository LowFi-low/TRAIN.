import { Copy, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../state/store';
import { ACTIVITY_ICON, Button, Empty, Field, IconButton, PageTitle, Section, Sheet, useConfirm } from '../ui/components';
import { exerciseHistory, setText, sortedSessions, usage } from '../logic/exercises';
import { ACTIVITY_TYPES, type Exercise } from '../logic/types';
import { fmt, weekStart } from '../logic/dates';
import { uid } from '../logic/util';
import { TYPE_LABEL } from '../logic/labels';
import { GoalLine, SessionRow } from './shared';
import type { FormRequest } from './SessionForm';

export function Training({ log, openExercise }: { log: (r: FormRequest) => void; openExercise: (id: string) => void }) {
  const { data, today } = useStore();
  const [edit, setEdit] = useState<Exercise | 'new' | null>(null);
  const all = sortedSessions(data);
  const week = all.filter((s) => s.date >= weekStart(today));
  const workouts = all.filter((s) => s.exercises?.length).slice(0, 5);
  const library = [...data.exercises].sort((a, b) => usage(data, b.id) - usage(data, a.id) || a.name.localeCompare(b.name));
  return (
    <>
      <PageTitle title="Training" sub="Jede Aktivität, jeden Tag." />
      <GoalLine date={today} />
      <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {ACTIVITY_TYPES.map((t) => {
          const Icon = ACTIVITY_ICON[t];
          return (
            <button key={t} type="button" onClick={() => log({ type: t })} className="flex min-h-20 min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl bg-tile px-1">
              <Icon size={20} strokeWidth={1.6} /><span className="text-center text-[12px] leading-tight">{TYPE_LABEL[t]}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-9 grid grid-cols-1 gap-x-12 lg:grid-cols-2">
        <div>
          <Section title="Diese Woche">
            {week.length ? week.map((s) => <SessionRow key={s.id} s={s} showDate onClick={() => log({ session: s })} />) : <Empty>Diese Woche noch nichts eingetragen. Wähle oben eine Aktivität.</Empty>}
          </Section>
          <Section title="Workout wiederholen">
            {workouts.length ? workouts.map((s) => (
              <div key={s.id} className="flex items-center gap-2 border-b border-line py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium">{s.name || TYPE_LABEL[s.type]} <span className="font-normal text-muted">· {fmt(s.date)}</span></p>
                  <p className="truncate text-[13px] text-muted">{s.exercises!.map((e) => data.exercises.find((x) => x.id === e.exerciseId)?.name).join(', ')}</p>
                </div>
                <Button onClick={() => log({ session: s, duplicate: true })} aria-label={`${s.name || TYPE_LABEL[s.type]} vom ${fmt(s.date)} kopieren`}><Copy size={16} />Kopieren</Button>
              </div>
            )) : <Empty>Gespeicherte Krafttrainings erscheinen hier zum Kopieren.</Empty>}
          </Section>
        </div>
        <div className="mt-9 lg:mt-0">
          <Section title="Übungen" action={<Button variant="ghost" className="!px-1" onClick={() => setEdit('new')}><Plus size={16} />Neu</Button>}>
            {library.length ? library.map((x) => {
              const last = exerciseHistory(data, x.id)[0];
              return (
                <div key={x.id} className="flex items-center gap-1 border-b border-line py-2">
                  <button type="button" className="min-w-0 flex-1 py-1 text-left" onClick={() => openExercise(x.id)}>
                    <span className="block truncate text-[15px] font-medium">{x.name}</span>
                    <span className="block truncate text-[13px] text-muted">{last ? `${fmt(last.session.date)}: ${last.sets.map(setText).join(' · ')}` : 'Noch nicht trainiert'}</span>
                  </button>
                  <IconButton label={`${x.name} umbenennen`} onClick={() => setEdit(x)}><Pencil size={16} /></IconButton>
                </div>
              );
            }) : <Empty>Übungen werden beim Eintragen automatisch gespeichert.</Empty>}
          </Section>
        </div>
      </div>
      {edit && <ExerciseSheet exercise={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </>
  );
}

function ExerciseSheet({ exercise, onClose }: { exercise: Exercise | null; onClose: () => void }) {
  const { data, update } = useStore();
  const confirm = useConfirm();
  const [name, setName] = useState(exercise?.name ?? '');
  const clean = name.trim().replace(/\s+/g, ' ');
  const taken = data.exercises.some((x) => x.id !== exercise?.id && x.name.toLowerCase() === clean.toLowerCase());
  const used = exercise ? usage(data, exercise.id) : 0;
  const save = () => {
    if (!clean || taken) return;
    update((d) => ({ ...d, exercises: exercise ? d.exercises.map((x) => (x.id === exercise.id ? { ...x, name: clean } : x)) : [...d.exercises, { id: uid(), name: clean }] }));
    onClose();
  };
  return (
    <Sheet title={exercise ? 'Übung bearbeiten' : 'Neue Übung'} onClose={onClose} footer={<>
      {exercise && <Button variant="danger" disabled={used > 0} onClick={() => confirm({ title: 'Übung löschen?', body: `„${exercise.name}“ wird aus deiner Liste entfernt.`, confirm: 'Löschen', run: () => { update((d) => ({ ...d, exercises: d.exercises.filter((x) => x.id !== exercise.id) })); onClose(); } })}><Trash2 size={16} />Löschen</Button>}
      <Button variant="primary" className="flex-1" disabled={!clean || taken} onClick={save}>Speichern</Button>
    </>}>
      <Field label="Name"><input className="field" autoFocus value={name} maxLength={60} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} /></Field>
      {taken && <p role="alert" className="mt-2 text-[14px] text-danger">Eine Übung mit diesem Namen gibt es schon.</p>}
      {used > 0 && <p className="mt-2 text-[13px] text-muted">In {used} Workout{used > 1 ? 's' : ''} verwendet: umbenennen geht, löschen nicht.</p>}
    </Sheet>
  );
}
