import { ChevronRight, Download, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { useStore } from '../state/store';
import { Button, Field, PageTitle, Section, useConfirm } from '../ui/components';
import { parseBackup } from '../logic/backup';
import { defaultData } from '../logic/defaults';
import { isActive, mappingAt } from '../logic/habits';
import { targetForWeek } from '../logic/days';
import { fmtLong, weekStart } from '../logic/dates';
import { TYPE_LABEL } from '../logic/labels';
import { localize } from '../logic/localize';
import { ACTIVITY_TYPES, type AppData, type SourceKey } from '../logic/types';
import { num, parseNum } from '../logic/util';
import { clearDraft } from './SessionForm';

export function Settings({ manageHabits }: { manageHabits: () => void }) {
  const { data, today, update } = useStore();
  const confirm = useConfirm();
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const week = weekStart(today);
  const map = mappingAt(data, today);

  async function exportData() {
    const filename = `habit-backup-${today}.json`;
    const json = JSON.stringify({ ...data, lastExport: today }, null, 2);
    const host = (window as any).claude;
    try {
      if (host?.use) {
        // the hosted preview has its own download dialog, which the user may decline
        const downloads = await host.use('downloads');
        if (!downloads) throw new Error('unavailable');
        await downloads.save({ filename, data: json });
      } else {
        const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
        const a = Object.assign(document.createElement('a'), { href: url, download: filename });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      }
    } catch { return setMessage({ text: 'Es wurde kein Backup gespeichert.', error: true }); }
    update((d) => ({ ...d, lastExport: today }));
    setMessage({ text: 'Backup erstellt. Bewahre die Datei sicher auf.' });
  }
  async function importData(f: File) {
    let res;
    try { res = parseBackup(await f.text()); } catch { return setMessage({ text: 'Die Datei konnte nicht gelesen werden.', error: true }); }
    if (!res.ok) return setMessage({ text: res.error, error: true });
    const next: AppData = localize(res.data);
    const count = (d: AppData) => `${d.sessions.length} Aktivitäten, ${d.habits.length} Gewohnheiten, ${d.measurements.length} Gewichtseinträge, ${d.tasks?.length ?? 0} Planaufgaben, ${d.diary?.length ?? 0} Tagebucheinträge`;
    confirm({
      title: 'Daten ersetzen?',
      body: `Das Backup enthält ${count(next)}. Es ersetzt die jetzigen Daten (${count(data)}). Exportiere vorher, wenn du diese behalten willst.`,
      confirm: 'Ersetzen',
      run: () => { clearDraft(); update(() => next); setMessage({ text: 'Backup importiert.' }); },
    });
  }
  const reset = () => confirm({
    title: 'Alles zurücksetzen?', body: 'Alle Aktivitäten, Tagebucheinträge, Planaufgaben, Gewohnheiten, Messungen und Einstellungen auf diesem Gerät werden gelöscht. Das lässt sich nicht rückgängig machen. Im Zweifel vorher ein Backup exportieren.', confirm: 'Alles löschen',
    run: () => { clearDraft(); update(() => defaultData(today)); setMessage({ text: 'Die App wurde zurückgesetzt.' }); },
  });
  const setMap = (key: SourceKey, id: string) => update((d) => {
    const next = { ...mappingAt(d, today) };
    if (id) next[key] = id; else delete next[key];
    return { ...d, mappings: [...d.mappings.filter((m) => m.from < week), { from: week, map: next }] };
  });

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Einstellungen" />
      <Section title="Ziele">
        <div className="grid grid-cols-2 gap-3 pt-3">
          <NumberSetting label="Startgewicht, kg" value={data.startWeight} valid={(n) => n >= 20 && n <= 400} save={(n) => update((d) => ({ ...d, startWeight: n }))} />
          <NumberSetting label="Zielgewicht, kg" value={data.targetWeight} valid={(n) => n >= 20 && n <= 400} save={(n) => update((d) => ({ ...d, targetWeight: n }))} />
          <Field label="Trainingstage pro Woche" className="col-span-2">
            <select className="field" value={targetForWeek(data, today)} onChange={(e) => update((d) => ({ ...d, weeklyTargets: [...d.weeklyTargets.filter((t) => t.from < week), { from: week, value: Number(e.target.value) }] }))}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n}>{n}</option>)}
            </select>
          </Field>
        </div>
      </Section>
      <Section title="Gewohnheiten">
        <button type="button" onClick={manageHabits} className="flex min-h-13 w-full items-center justify-between text-left text-[15px]">Gewohnheiten verwalten<ChevronRight size={17} className="text-muted" /></button>
      </Section>
      <Section title="Verknüpfungen">
        <p className="pt-3 text-[13px] text-muted">Zu welcher Gewohnheit jede Aktivität zählt. Jeweils nur eine, damit nichts doppelt zählt. Änderungen gelten ab diesem Montag.</p>
        {([...ACTIVITY_TYPES, 'Bodyweight'] as SourceKey[]).map((k) => (
          <label key={k} className="grid grid-cols-2 items-center gap-3 border-b border-line py-2">
            <span className="text-[14px]">{k === 'Bodyweight' ? 'Gewichtsmessung' : TYPE_LABEL[k]}</span>
            <select className="field" value={map[k] ?? ''} onChange={(e) => setMap(k, e.target.value)}>
              <option value="">Keine</option>
              {data.habits.filter((h) => isActive(h) || h.id === map[k]).map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
          </label>
        ))}
      </Section>
      <Section title="Daten">
        <p className="py-3 text-[13px] text-muted">Alles wird nur in diesem Browser auf diesem Gerät gespeichert. Die Backup-Datei ist deine Sicherung und der Weg auf ein anderes Gerät.{data.lastExport ? ` Letzter Export: ${fmtLong(data.lastExport)}.` : ' Noch kein Backup.'}</p>
        <div className="flex flex-wrap gap-2">
          <Button className="flex-1" onClick={exportData}><Download size={17} />JSON exportieren</Button>
          <Button className="flex-1" onClick={() => file.current!.click()}><Upload size={17} />Backup importieren</Button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" hidden aria-label="Backup-Datei" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void importData(f); }} />
        {message && <p role="status" className={`mt-3 text-[14px] ${message.error ? 'text-danger' : 'text-sage'}`}>{message.text}</p>}
        <Button variant="danger" className="mt-6 !px-0" onClick={reset}>App-Daten zurücksetzen</Button>
      </Section>
    </div>
  );
}

function NumberSetting({ label, value, save, valid }: { label: string; value: number; save: (n: number) => void; valid: (n: number) => boolean }) {
  const [text, setText] = useState<string | null>(null);
  const n = text === null ? value : parseNum(text);
  const bad = n === null || !valid(n);
  return (
    <Field label={label}>
      <input className="field" inputMode="decimal" aria-invalid={bad} value={text ?? num(value)}
        onChange={(e) => { setText(e.target.value); const x = parseNum(e.target.value); if (x !== null && valid(x)) save(x); }}
        onBlur={() => setText(null)} />
      {bad && <span role="alert" className="text-[12px] text-danger">20 bis 400 kg</span>}
    </Field>
  );
}
