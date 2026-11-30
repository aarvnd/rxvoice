import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import type { Prescription } from '@/lib/api';
import { cn } from '@/lib/utils';

const STEPS = ['Speak', 'Review', 'Confirm', 'Print and read'];

// Shows where the doctor is in the flow: speak, review, confirm, print and read.
export function FlowStepper({ step }: { step: number }) {
  return (
    <ol className="flex items-center gap-1.5" aria-label="Prescription steps">
      {STEPS.map((label, i) => {
        const done = i < step;
        const current = i === step;
        return (
          <li key={label} className="flex items-center gap-1.5" aria-current={current ? 'step' : undefined}>
            <span
              className={cn(
                'flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors duration-300',
                done && 'border-transparent bg-accent-soft text-accent',
                current && 'border-accent bg-surface text-ink shadow-card',
                !done && !current && 'border-line text-soft',
              )}
            >
              {done ? (
                <Check className="size-3" strokeWidth={3} />
              ) : (
                <span className={cn('font-mono text-[10px]', current ? 'text-accent' : 'text-soft')}>{i + 1}</span>
              )}
              <span className={cn(!current && 'hidden md:inline')}>{label}</span>
            </span>
            {i < STEPS.length - 1 && <span className={cn('h-px w-3 sm:w-5', done ? 'bg-accent' : 'bg-line')} aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}

// Ticks off what has been understood from the dictation so far.
export function HeardChecklist({ rx }: { rx: Prescription }) {
  const meds = rx.medicines.filter((m) => m.name.trim()).length;
  const items = [
    { label: 'Patient', ok: !!rx.patient.name.trim() },
    { label: 'Age', ok: rx.patient.age !== null },
    { label: 'Complaint', ok: !!rx.complaints.trim() || !!rx.diagnosis.trim() },
    { label: meds > 0 ? `${meds} ${meds === 1 ? 'medicine' : 'medicines'}` : 'Medicines', ok: meds > 0 },
    { label: 'Follow-up', ok: !!rx.followUp.trim() || !!rx.followUpDate },
  ];
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Heard so far">
      {items.map((it) => (
        <motion.li
          key={it.label.replace(/^\d+ /, '')}
          layout
          className={cn(
            'flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors duration-300',
            it.ok ? 'border-transparent bg-accent-soft text-accent' : 'border-dashed border-line text-soft',
          )}
        >
          {it.ok ? (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 22 }}>
              <Check className="size-3" strokeWidth={3} />
            </motion.span>
          ) : (
            <span className="h-1.5 w-1.5 rounded-full bg-line" aria-hidden />
          )}
          {it.label}
        </motion.li>
      ))}
    </ul>
  );
}

// Recording status pill with a running timer.
export function ListeningPill({ listening }: { listening: boolean }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!listening) return;
    setSeconds(0);
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [listening]);
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return (
    <span
      className={cn(
        'inline-flex h-7 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors',
        listening ? 'border-danger/30 bg-danger-soft text-danger' : 'border-line bg-surface text-soft',
      )}
      aria-live="polite"
    >
      <span className="relative flex h-2 w-2">
        {listening && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-60" />}
        <span className={cn('relative inline-flex h-2 w-2 rounded-full', listening ? 'bg-danger' : 'bg-accent')} />
      </span>
      {listening ? (
        <>
          Recording <span className="font-mono tabular-nums">{mm}:{ss}</span>
        </>
      ) : (
        'Ready'
      )}
    </span>
  );
}

// Card surface with a soft light that follows the pointer.
export function Spotlight({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--sx', `${e.clientX - r.left}px`);
    el.style.setProperty('--sy', `${e.clientY - r.top}px`);
  };
  return (
    <div ref={ref} onMouseMove={onMove} className={cn('spotlight', className)}>
      {children}
    </div>
  );
}
