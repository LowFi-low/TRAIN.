import { Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useStore } from '../state/store';
import { Button, Sheet } from '../ui/components';
import { appendSpoken, entryFor, setEntry } from '../logic/diary';
import { fmtLong } from '../logic/dates';

/**
 * In-page speech recognition, only where it is dependable. On iPhone and iPad it is not
 * (above all in Home Screen apps), so there the keyboard's own dictation is used.
 */
function recognizer(): any {
  const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (apple || import.meta.env.VITE_SINGLE) return null;
  return (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition ?? null;
}

/** The diary entry of one day. Fills the height its parent gives it. */
export function Diary({ date }: { date: string }) {
  const { data, today, update } = useStore();
  const [all, setAll] = useState(false);
  const [listening, setListening] = useState(false);
  const [hint, setHint] = useState('');
  const field = useRef<HTMLTextAreaElement>(null);
  const active = useRef<any>(null);
  const text = entryFor(data, date);
  const entries = [...(data.diary ?? [])].sort((a, b) => b.date.localeCompare(a.date));

  const stop = () => { active.current?.stop(); active.current = null; setListening(false); };
  useEffect(() => stop, [date]);

  const keyboard = () => {
    // must run directly inside the tap, otherwise iOS does not open the keyboard
    const el = field.current!;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
    setHint('Jetzt das Mikrofon auf der Tastatur antippen.');
  };
  function speak() {
    if (listening) return stop();
    const Recognition = recognizer();
    if (!Recognition) return keyboard();
    const r = new Recognition();
    r.lang = 'de-DE'; r.continuous = true; r.interimResults = false;
    r.onresult = (e: any) => {
      let spoken = '';
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) spoken += e.results[i][0].transcript;
      update((d) => setEntry(d, date, appendSpoken(entryFor(d, date), spoken)));
    };
    r.onerror = () => { setHint('Aufnahme fehlgeschlagen. Nutze das Mikrofon der Tastatur.'); };
    r.onend = () => { active.current = null; setListening(false); };
    try { r.start(); active.current = r; setListening(true); setHint('Ich höre zu …'); } catch { keyboard(); }
  }

  return (
    <div className="flex h-full min-w-0 flex-col">
      <div className="flex h-9 items-center justify-between gap-1">
        <h2 className="truncate text-[12px] font-semibold uppercase tracking-[0.08em] text-muted">Tagebuch</h2>
        {date === today && entries.length > 0 && <button type="button" aria-label="Alle Einträge" onClick={() => setAll(true)} className="min-h-9 shrink-0 px-1 text-[13px] font-medium text-sage">Alle</button>}
      </div>
      <textarea ref={field} className="field !min-h-40 flex-1 resize-none !px-2.5 leading-snug" aria-label={`Tagebuch ${fmtLong(date)}`} placeholder="Was hast du erlebt?"
        value={text} onChange={(e) => update((d) => setEntry(d, date, e.target.value))} />
      <Button variant={listening ? 'primary' : 'quiet'} className="mt-2 w-full !px-2 !text-[14px]" onClick={speak}>
        {listening ? <><Square size={14} fill="currentColor" />Beenden</> : <><Mic size={17} />Einsprechen</>}
      </Button>
      <p aria-live="polite" className="mt-1 text-[11px] leading-tight text-muted">{hint}</p>
      {all && (
        <Sheet title="Tagebuch" onClose={() => setAll(false)}>
          {entries.map((e) => (
            <div key={e.date} className="border-b border-line py-3">
              <p className="text-[13px] text-muted">{fmtLong(e.date)}</p>
              <p className="whitespace-pre-wrap break-words text-[15px]">{e.text}</p>
            </div>
          ))}
          <p className="pt-3 text-[12px] text-muted">Zum Ändern den Tag im Kalender antippen.</p>
        </Sheet>
      )}
    </div>
  );
}
