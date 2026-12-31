import { createContext, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Activity, Bike, Dumbbell, Footprints, PersonStanding, Waves, Flower2, StretchHorizontal, Volleyball, Move, Orbit, X } from 'lucide-react';
import type { ActivityType } from '../logic/types';

export const ACTIVITY_ICON: Record<ActivityType, typeof Activity> = {
  'Strength Training': Dumbbell, Football: Volleyball, Running: Footprints, Cycling: Bike, Swimming: Waves,
  Calisthenics: PersonStanding, Mobility: Move, Stretching: StretchHorizontal, Flexibility: Orbit, Yoga: Flower2, Other: Activity,
};

export const Tile = ({ children, tone }: { children: ReactNode; tone?: 'train' | 'move' }) => (
  <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone === 'train' ? 'bg-train text-white' : tone === 'move' ? 'bg-move text-white' : 'bg-tile text-ink'}`}>{children}</span>
);

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'quiet' | 'ghost' | 'danger' };
export function Button({ variant = 'quiet', className = '', ...p }: BtnProps) {
  const styles = { primary: 'bg-sage text-white', quiet: 'bg-tile text-ink', ghost: 'text-sage', danger: 'text-danger' }[variant];
  return <button type="button" {...p} className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-4 text-[15px] font-medium ${styles} ${className}`} />;
}
export const IconButton = ({ label, children, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) => (
  <button type="button" aria-label={label} title={label} {...p} className={`grid size-11 shrink-0 place-items-center rounded-xl text-muted hover:bg-tile ${className}`}>{children}</button>
);

export const Section = ({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) => (
  <section className="mt-9 first:mt-0">
    <div className="mb-1 flex min-h-11 items-center justify-between gap-3 border-b border-line">
      <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">{title}</h2>
      {action}
    </div>
    {children}
  </section>
);
export const PageTitle = ({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) => (
  <header className="mb-7 flex items-start justify-between gap-3">
    <div className="min-w-0">
      <h1 className="text-[26px] font-semibold tracking-tight">{title}</h1>
      {sub && <p className="mt-0.5 text-[15px] text-muted">{sub}</p>}
    </div>
    {action}
  </header>
);
export const Empty = ({ children }: { children: ReactNode }) => <p className="py-6 text-[15px] text-muted">{children}</p>;

export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return <label className={`block min-w-0 ${className}`}><span className="mb-1 block text-[13px] text-muted">{label}</span>{children}</label>;
}

export function Segmented<T extends string>({ options, value, onChange, label }: { options: readonly (T | [T, string])[]; value: T | ''; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex w-full gap-1 rounded-xl bg-tile p-1">
      {options.map((o) => {
        const [v, text] = Array.isArray(o) ? o : [o, o];
        return <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v as T)} className={`min-h-9 min-w-0 flex-1 rounded-lg px-1 text-[13px] font-medium ${v === value ? 'bg-white text-ink shadow-[0_0_0_1px_#E8EAE6]' : 'text-muted'}`}>{text}</button>;
      })}
    </div>
  );
}

/** Bottom sheet on phones, centred dialog on larger screens. */
export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); document.body.style.overflow = 'hidden'; return () => { d.close(); if (!document.querySelector('dialog[open]')) document.body.style.overflow = ''; }; }, []);
  return (
    <dialog ref={ref} aria-label={title} onClose={() => { if (ref.current && !ref.current.open) ref.current.showModal(); }} onCancel={(e) => { e.preventDefault(); e.stopPropagation(); onClose(); }}
      className="m-0 mt-auto h-fit max-h-[92dvh] w-full max-w-full overflow-hidden rounded-t-3xl bg-bg p-0 text-ink backdrop:bg-ink/30 sm:m-auto sm:max-w-lg sm:rounded-3xl">
      <div className="flex max-h-[92dvh] flex-col">
        <div className="flex items-center justify-between border-b border-line py-2 pl-5 pr-3">
          <h2 className="text-[17px] font-semibold">{title}</h2>
          <IconButton label="Schließen" onClick={onClose}><X size={20} /></IconButton>
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
        {footer && <div className="flex gap-2 border-t border-line px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </dialog>
  );
}

interface Ask { title: string; body: string; confirm: string; run: () => void }
const ConfirmCtx = createContext<(a: Ask) => void>(() => {});
export const useConfirm = () => useContext(ConfirmCtx);
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [ask, setAsk] = useState<Ask | null>(null);
  return (
    <ConfirmCtx.Provider value={setAsk}>
      {children}
      {ask && (
        <Sheet title={ask.title} onClose={() => setAsk(null)} footer={<>
          <Button className="flex-1" onClick={() => setAsk(null)}>Abbrechen</Button>
          <Button variant="primary" className="flex-1 !bg-danger" onClick={() => { setAsk(null); ask.run(); }}>{ask.confirm}</Button>
        </>}>
          <p className="text-[15px] leading-relaxed">{ask.body}</p>
        </Sheet>
      )}
    </ConfirmCtx.Provider>
  );
}

export const Bar = ({ ratio, label }: { ratio: number; label: string }) => (
  <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio * 100)} className="h-1 overflow-hidden rounded-full bg-line">
    <div className="h-full rounded-full bg-sage" style={{ width: `${ratio * 100}%` }} />
  </div>
);
