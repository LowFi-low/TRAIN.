import { ChevronLeft, ChevronRight, Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useStore } from '../state/store';
import { Button, IconButton, Section, Sheet } from '../ui/components';
import { appendSpoken, entryFor, setEntry } from '../logic/diary';
import { addDays, fmtLong } from '../logic/dates';

/**
 * In-page speech recognition, only where it is dependable. On iPhone and iPad it is not
 * (above all in Home Screen apps), so there the keyboard's own dictation is used.
 */
function recognizer(): any {
  const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (apple || import.meta.env.VITE_SINGLE) return null;
  return (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition ?? null;
}

export function Diary() {
  const { data, today, update } = useStore();
  const [picked, setPicked] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const [listening, setListening] = useState(false);
  const [hint, setHint] = useState('');
  const field = useRef<HTMLTextAreaElement>(null);
  const active = useRef<any>(null);
  const day = picked ?? today;
  const text = entryFor(data, day);
  const entries = [...(data.diary ?? [])].sort((a, b) => b.date.localeCompare(a.date));

  const stop = () => { active.current?.stop(); active.current = null; setListening(false); };
  useEffect(() => stop, [day]);
  const choose = (d: string) => { stop(); setHint(''); setPicked(d === today ? null : d); };

  const keyboard = () => {
    // must run directly inside the tap, otherwise iOS does not open the keyboard
    const el = field.current!;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
    setHint('Tippe jetzt unten auf der Tastatur auf das Mikrofon und sprich.');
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
      update((d) => setEntry(d, day, appendSpoken(entryFor(d, day), spoken)));
    };
    r.onerror = () => { setHint('Die Aufnahme hat nicht geklappt. Nutze das Mikrofon deiner Tastatur.'); };
    r.onend = () => { active.current = null; setListening(false); };
    try { r.start(); active.current = r; setListening(true); setHint('Ich höre zu …'); } catch { keyboard(); }
  }

  return (
    <div className="mb-9 max-w-xl">
      <Section title="Tagebuch" action={entries.length > 0 && <Button variant="ghost" className="!px-1" onClick={() => setAll(true)}>Alle Einträge</Button>}>
        <div className="flex items-center justify-between">
          <IconButton label="Tagebuch: vorheriger Tag" onClick={() => choose(addDays(day, -1))}><ChevronLeft size={18} /></IconButton>
          <p className="text-[13px] text-muted">{day === today ? 'Heute' : fmtLong(day)}</p>
          <IconButton label="Tagebuch: nächster Tag" disabled={day >= today} onClick={() => choose(addDays(day, 1))}><ChevronRight size={18} /></IconButton>
        </div>
        <textarea ref={field} className="field mt-1 leading-relaxed" rows={5} aria-label={`Tagebuch ${fmtLong(day)}`} placeholder="Was hast du erlebt?"
          value={text} onChange={(e) => update((d) => setEntry(d, day, e.target.value))} />
        <Button variant={listening ? 'primary' : 'quiet'} className="mt-2 w-full" onClick={speak}>
          {listening ? <><Square size={15} fill="currentColor" />Aufnahme beenden</> : <><Mic size={18} />Einsprechen</>}
        </Button>
        <p aria-live="polite" className="mt-2 text-[12px] text-muted">{hint || (text ? 'Automatisch gespeichert.' : '')}</p>
      </Section>
      {all && (
        <Sheet title="Tagebuch" onClose={() => setAll(false)}>
          {entries.map((e) => (
            <button key={e.date} type="button" onClick={() => { choose(e.date); setAll(false); }} className="block w-full border-b border-line py-3 text-left">
              <span className="block text-[13px] text-muted">{fmtLong(e.date)}</span>
              <span className="block whitespace-pre-wrap break-words text-[15px]">{e.text}</span>
            </button>
          ))}
        </Sheet>
      )}
    </div>
  );
}
