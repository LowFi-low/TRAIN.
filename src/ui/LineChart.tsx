import { useEffect, useRef, useState } from 'react';
import { fmt, fromKey } from '../logic/dates';
import { num } from '../logic/util';

export interface Point { date: string; value: number; note?: string }

/** Single series, spaced by real dates. Tap or hover (or use the arrow keys) to read a point. */
export function LineChart({ points, unit, target, label }: { points: Point[]; unit: string; target?: number; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(320);
  const [sel, setSel] = useState<number | null>(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(box.current!); return () => ro.disconnect();
  }, []);
  const H = 190, L = 38, R = 14, T = 14, B = 26;
  const values = points.map((p) => p.value).concat(target ?? []);
  let lo = Math.min(...values), hi = Math.max(...values);
  const pad = (hi - lo) * 0.12 || 2; lo = Math.max(0, Math.floor(lo - pad)); hi = Math.ceil(hi + pad);
  const times = points.map((p) => fromKey(p.date).getTime());
  const t0 = times[0], span = times[times.length - 1] - t0;
  const x = (i: number) => (span ? L + ((times[i] - t0) / span) * (w - L - R) : (L + w - R) / 2);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const i = sel === null || sel >= points.length ? points.length - 1 : sel;
  const p = points[i];
  const nearest = (clientX: number) => {
    const px = clientX - box.current!.getBoundingClientRect().left;
    setSel(points.reduce((best, _, j) => (Math.abs(x(j) - px) < Math.abs(x(best) - px) ? j : best), 0));
  };
  return (
    <figure className="m-0">
      <figcaption aria-live="polite" className="flex items-baseline justify-between text-[13px] text-muted">
        <span>{fmt(p.date, { day: 'numeric', month: 'short', year: 'numeric' })}{p.note ? ` · ${p.note}` : ''}</span>
        <span className="text-[15px] font-semibold text-ink">{num(p.value)} {unit}</span>
      </figcaption>
      <div ref={box} className="w-full">
        <svg width={w} height={H} role="img" aria-label={label} tabIndex={0} className="block touch-pan-y select-none"
          onPointerMove={(e) => nearest(e.clientX)} onPointerDown={(e) => nearest(e.clientX)}
          onKeyDown={(e) => { if (e.key === 'ArrowLeft') setSel(Math.max(0, i - 1)); if (e.key === 'ArrowRight') setSel(Math.min(points.length - 1, i + 1)); }}>
          {[lo, (lo + hi) / 2, hi].map((v) => <g key={v}><line x1={L} x2={w - R} y1={y(v)} y2={y(v)} stroke="#E8EAE6" /><text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#777D78">{num(Math.round(v * 10) / 10)}</text></g>)}
          {target !== undefined && <g><line x1={L} x2={w - R} y1={y(target)} y2={y(target)} stroke="#777D78" strokeDasharray="4 4" /><text x={w - R} y={y(target) - 5} textAnchor="end" fontSize="11" fill="#777D78">Ziel {num(target)}</text></g>}
          <polyline points={points.map((q, j) => `${x(j)},${y(q.value)}`).join(' ')} fill="none" stroke="#64836C" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {sel !== null && <line x1={x(i)} x2={x(i)} y1={T} y2={H - B} stroke="#B7BCB6" />}
          {points.map((q, j) => <circle key={j} cx={x(j)} cy={y(q.value)} r={j === i ? 5 : points.length > 40 ? 0 : 4} fill="#64836C" stroke="#F8F8F6" strokeWidth="2" />)}
          <text x={L} y={H - 6} fontSize="11" fill="#777D78">{fmt(points[0].date)}</text>
          {span > 0 && <text x={w - R} y={H - 6} textAnchor="end" fontSize="11" fill="#777D78">{fmt(points[points.length - 1].date)}</text>}
        </svg>
      </div>
    </figure>
  );
}
