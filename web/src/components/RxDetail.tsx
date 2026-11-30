import { Printer, Repeat2, Volume2 } from 'lucide-react';
import type { Prescription } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/primitives';
import { DoseSchedule, MedicineIcon } from '@/components/Medical';
import { formatDateTime, relativeDay } from '@/lib/utils';

// Read-only view of a saved prescription, used in the last-visit sheet and the timeline.
export function RxDetail({
  rx,
  compact,
  onPrint,
  onRepeat,
  onRead,
}: {
  rx: Prescription;
  compact?: boolean;
  onPrint: (rx: Prescription) => void;
  onRepeat: (rx: Prescription) => void;
  onRead?: (rx: Prescription) => void;
}) {
  return (
    <div className="space-y-4">
      {!compact && (
        <div>
          <p className="text-lg font-semibold tracking-tight">{rx.patient.name}</p>
          <p className="text-[13px] text-soft">
            {[rx.patient.age ? `${rx.patient.age} yrs` : '', rx.patient.gender === 'M' ? 'Male' : rx.patient.gender === 'F' ? 'Female' : '']
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="accent">{relativeDay(rx.createdAt)}</Badge>
        <span className="font-mono text-xs text-soft">{formatDateTime(rx.createdAt)}</span>
      </div>
      {(rx.complaints || rx.diagnosis) && (
        <p className="text-sm leading-relaxed">
          {rx.complaints}
          {rx.diagnosis ? <span className="text-soft"> · {rx.diagnosis}</span> : null}
        </p>
      )}
      <ol className="divide-y divide-line/70 rounded-lg border border-line">
        {rx.medicines.map((m, i) => (
          <li key={i} className="flex gap-3 px-3 py-2.5">
            <span className="mt-0.5 text-accent"><MedicineIcon dose={m.dose} /></span>
            <div className="min-w-0">
              <p className="text-sm font-medium">
                {m.name} <span className="font-mono text-[13px] font-normal text-soft">{m.strength}</span>
              </p>
              <p className="mt-0.5 font-mono text-xs text-soft">{[m.dose, m.frequency, m.timing, m.duration].filter(Boolean).join(' · ')}</p>
              <div className="mt-1.5">
                <DoseSchedule frequency={m.frequency} timing={m.timing} />
              </div>
            </div>
          </li>
        ))}
      </ol>
      {rx.advice && (
        <p className="text-[13px] leading-relaxed text-soft">
          <span className="font-medium text-ink">Advice:</span> {rx.advice}
        </p>
      )}
      {rx.followUp && (
        <p className="text-[13px] text-soft">
          <span className="font-medium text-ink">Follow-up:</span> {rx.followUp}
        </p>
      )}
      <div className="flex flex-wrap gap-2 pt-1">
        <Button size="sm" variant="primary" onClick={() => onRepeat(rx)}>
          <Repeat2 /> Repeat last prescription
        </Button>
        <Button size="sm" onClick={() => onPrint(rx)}>
          <Printer /> Print
        </Button>
        {onRead && (
          <Button size="sm" onClick={() => onRead(rx)}>
            <Volume2 /> Read (Hindi)
          </Button>
        )}
      </div>
    </div>
  );
}
