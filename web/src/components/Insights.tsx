import { useMemo } from 'react';
import { motion } from 'framer-motion';
import type { Prescription } from '@/lib/api';
import { MedicineIcon } from '@/components/Medical';
import { Card } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

const DAY_MS = 86400000;
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Top medicines across the given prescriptions, as animated horizontal bars. */
export function MostPrescribed({ items }: { items: Prescription[] }) {
  const top = useMemo(() => {
    const counts = new Map<string, { name: string; dose: string; count: number }>();
    for (const rx of items) {
      for (const m of rx.medicines) {
        const key = m.name.trim().toLowerCase();
        if (!key) continue;
        const cur = counts.get(key);
        if (cur) cur.count++;
        else counts.set(key, { name: m.name.trim(), dose: m.dose, count: 1 });
      }
    }
    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 5);
  }, [items]);
  const max = top[0]?.count || 1;

  return (
    <Card className="min-w-0 p-5">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <p className="label">Most prescribed</p>
        <p className="text-xs text-soft">
          from <span className="font-mono">{items.length}</span> prescriptions
        </p>
      </div>
      {top.length === 0 ? (
        <p className="py-4 text-[13px] text-soft">Medicines appear here after the first confirmed prescription.</p>
      ) : (
        <ul className="space-y-3">
          {top.map((m, i) => (
            <li key={m.name} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_1.5rem] items-center gap-3">
              <span className="flex min-w-0 items-center gap-2 text-[13px] font-medium">
                <span className="shrink-0 text-accent">
                  <MedicineIcon dose={m.dose} />
                </span>
                <span className="truncate">{m.name}</span>
              </span>
              <span className="h-2 overflow-hidden rounded-full bg-muted">
                <motion.span
                  className={cn('block h-full rounded-full', i === 0 ? 'bg-accent' : 'bg-accent/55')}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(8, (m.count / max) * 100)}%` }}
                  transition={{ duration: 0.7, delay: 0.08 * i, ease: [0.24, 1, 0.4, 1] }}
                />
              </span>
              <span className="text-right font-mono text-xs tabular-nums text-soft">{m.count}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Prescriptions per day for the last 7 days, as a small bar strip. */
export function VisitsWeek({ items }: { items: Prescription[] }) {
  const days = useMemo(() => {
    const today = dayStart(new Date());
    const out = Array.from({ length: 7 }, (_, i) => {
      const t = today - (6 - i) * DAY_MS;
      return { t, count: 0, label: new Date(t).toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 2) };
    });
    for (const rx of items) {
      if (!rx.createdAt) continue;
      const idx = 6 - Math.round((today - dayStart(new Date(rx.createdAt))) / DAY_MS);
      if (idx >= 0 && idx < 7) out[idx].count++;
    }
    return out;
  }, [items]);
  const max = Math.max(1, ...days.map((d) => d.count));
  const total = days.reduce((s, d) => s + d.count, 0);
  const W = 30;
  const H = 64;

  return (
    <Card className="flex min-w-0 flex-col p-5">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <p className="label">Last 7 days</p>
        <p className="text-xs text-soft">
          <span className="font-mono text-ink">{total}</span> {total === 1 ? 'visit' : 'visits'}
        </p>
      </div>
      <svg
        viewBox={`0 0 ${W * 7} ${H + 16}`}
        className="mt-auto h-24 w-full"
        role="img"
        aria-label={`Visits in the last 7 days: ${days.map((d) => `${d.label} ${d.count}`).join(', ')}`}
      >
        <line x1="0" x2={W * 7} y1={H + 0.5} y2={H + 0.5} className="stroke-line" strokeWidth="1" />
        {days.map((d, i) => {
          const h = d.count === 0 ? 2 : Math.max(6, (d.count / max) * (H - 14));
          const last = i === 6;
          return (
            <g key={d.t}>
              <motion.rect
                x={i * W + 8}
                width={W - 16}
                rx="3"
                className={d.count === 0 ? 'fill-line' : last ? 'fill-accent' : 'fill-accent/50'}
                initial={{ height: 0, y: H }}
                animate={{ height: h, y: H - h }}
                transition={{ duration: 0.6, delay: 0.05 * i, ease: [0.24, 1, 0.4, 1] }}
              />
              {d.count > 0 && (
                <text x={i * W + W / 2} y={H - h - 4} textAnchor="middle" fontSize="9" className="fill-soft font-mono">
                  {d.count}
                </text>
              )}
              <text x={i * W + W / 2} y={H + 12} textAnchor="middle" fontSize="8.5" className={last ? 'fill-ink' : 'fill-soft'}>
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </Card>
  );
}

/** A row of dots, one per visit (capped), used on patient cards. */
export function VisitDots({ visits }: { visits: number }) {
  const shown = Math.min(visits, 6);
  return (
    <span className="flex items-center gap-1" aria-label={`${visits} ${visits === 1 ? 'visit' : 'visits'}`}>
      {Array.from({ length: shown }, (_, i) => (
        <span key={i} className={cn('h-1.5 w-1.5 rounded-full', i === 0 ? 'bg-accent' : 'bg-accent/40')} />
      ))}
      {visits > shown && <span className="font-mono text-[10px] text-soft">+{visits - shown}</span>}
    </span>
  );
}
