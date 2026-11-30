import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CalendarDays, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { emptyMedicine, type Medicine, type Prescription, type Warning } from '@/lib/api';
import { Badge, Card, CardContent, CardHeader, CardTitle, Input, Skeleton, Textarea } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/overlays';
import { InfoTip } from '@/components/InfoTip';
import { cn } from '@/lib/utils';
import { DoseSchedule, EcgLine, MedicineIcon, PrescriptionArt } from '@/components/Medical';

const GENDERS = [
  { value: 'M', label: 'Male' },
  { value: 'F', label: 'Female' },
];

const COLS: { key: keyof Medicine; label: string; mono?: boolean; width: string; placeholder: string }[] = [
  { key: 'name', label: 'Medicine', width: 'min-w-[150px]', placeholder: 'Medicine name' },
  { key: 'strength', label: 'Strength', mono: true, width: 'min-w-[84px]', placeholder: '500 mg' },
  { key: 'dose', label: 'Dose', mono: true, width: 'min-w-[92px]', placeholder: '1 tablet' },
  { key: 'frequency', label: 'Frequency', width: 'min-w-[140px]', placeholder: 'Twice a day' },
  { key: 'timing', label: 'Timing', width: 'min-w-[110px]', placeholder: 'After food' },
  { key: 'duration', label: 'Duration', mono: true, width: 'min-w-[84px]', placeholder: '5 days' },
];

export function RxCard({
  rx,
  warnings,
  parsing,
  active,
  onChange,
}: {
  rx: Prescription;
  warnings: Warning[];
  parsing: boolean;
  active: boolean;
  onChange: (next: Prescription) => void;
}) {
  const setPatient = (patch: Partial<Prescription['patient']>) => onChange({ ...rx, patient: { ...rx.patient, ...patch } });
  const setMed = (i: number, patch: Partial<Medicine>) =>
    onChange({ ...rx, medicines: rx.medicines.map((m, idx) => (idx === i ? { ...m, ...patch } : m)) });
  const addMed = () => onChange({ ...rx, medicines: [...rx.medicines, emptyMedicine()] });
  const removeMed = (i: number) => onChange({ ...rx, medicines: rx.medicines.filter((_, idx) => idx !== i) });

  const unclearCount = rx.medicines.filter((m) => m.unclear).length;
  const general = warnings.filter((w) => w.medicineIndex === null || w.medicineIndex === undefined);

  return (
    <Card className={cn('overflow-hidden', active && 'beam')}>
      <CardHeader>
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft font-serif text-base font-bold text-accent" aria-hidden>
            Rx
          </span>
          <div>
            <CardTitle className="flex items-center gap-1.5">
              Prescription
              <InfoTip label="About this card">
                This card fills in as you speak. Every field can be edited. Amber rows were not recognised and need a check before saving.
              </InfoTip>
            </CardTitle>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <EcgLine className="hidden sm:block" active={active} />
          {parsing && <Badge variant="accent">Reading dictation</Badge>}
          {unclearCount > 0 && (
            <Badge variant="warn">
              <AlertTriangle /> {unclearCount} to check
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Patient */}
        <section className="grid grid-cols-6 gap-3">
          <label className="col-span-6 sm:col-span-3">
            <span className="label mb-1.5 block">Patient name</span>
            <Input value={rx.patient.name} onChange={(e) => setPatient({ name: e.target.value })} placeholder="Full name" />
          </label>
          <label className="col-span-3 sm:col-span-1">
            <span className="label mb-1.5 block">Age</span>
            <Input
              className="font-mono"
              inputMode="numeric"
              value={rx.patient.age ?? ''}
              onChange={(e) => {
                const n = parseInt(e.target.value.replace(/\D/g, ''), 10);
                setPatient({ age: Number.isFinite(n) ? n : null });
              }}
              placeholder="--"
            />
          </label>
          <div className="col-span-3 sm:col-span-2">
            <span className="label mb-1.5 block">Gender</span>
            <Select
              ariaLabel="Gender"
              value={rx.patient.gender}
              onValueChange={(v) => setPatient({ gender: v as 'M' | 'F' })}
              options={GENDERS}
              placeholder="Select"
            />
          </div>
          <label className="col-span-6 sm:col-span-3">
            <span className="label mb-1.5 block">Complaints</span>
            <Input value={rx.complaints} onChange={(e) => onChange({ ...rx, complaints: e.target.value })} placeholder="Fever, body ache" />
          </label>
          <label className="col-span-6 sm:col-span-3">
            <span className="label mb-1.5 block">Diagnosis</span>
            <Input value={rx.diagnosis} onChange={(e) => onChange({ ...rx, diagnosis: e.target.value })} placeholder="Optional" />
          </label>
        </section>

        {/* Medicines */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <span className="label">Medicines</span>
            <Button size="sm" variant="ghost" onClick={addMed}>
              <Plus /> Add row
            </Button>
          </div>

          <div className="rounded-lg border border-line">
            {parsing && rx.medicines.length === 0 ? (
              <div className="space-y-3 p-4">
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-11/12" />
                <Skeleton className="h-5 w-4/5" />
              </div>
            ) : rx.medicines.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-8 text-center">
                <PrescriptionArt />
                <p className="mt-4 text-sm font-semibold text-ink">No medicines yet</p>
                <p className="mt-1 text-[13px] text-soft">Dictate, use the sample, or add a row.</p>
              </div>
            ) : (
              <div className="scroll-thin overflow-x-auto">
                <div className="min-w-[640px]">
                  <div className="grid grid-cols-[24px_1.5fr_0.8fr_0.9fr_1.35fr_1.1fr_0.8fr_32px] items-center gap-1 border-b border-line bg-muted/50 px-2 py-2">
                    <span className="label text-center">#</span>
                    {COLS.map((c) => (
                      <span key={c.key} className="label px-2">
                        {c.label}
                      </span>
                    ))}
                    <span />
                  </div>
                  <AnimatePresence initial={false}>
                    {rx.medicines.map((m, i) => {
                      const rowWarnings = warnings.filter((w) => w.medicineIndex === i);
                      const danger = rowWarnings.some((w) => w.level === 'danger');
                      return (
                        <motion.div
                          key={i}
                          layout
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.22, ease: 'easeOut' }}
                          className={cn(
                            'overflow-hidden border-b border-line/70 last:border-b-0',
                            m.unclear && 'bg-warn-soft/60',
                            danger && !m.unclear && 'bg-danger-soft/50',
                          )}
                        >
                          <div className="grid grid-cols-[24px_1.5fr_0.8fr_0.9fr_1.35fr_1.1fr_0.8fr_32px] items-center gap-1 px-2 py-1.5">
                            <span className="flex justify-center text-accent" title={`Medicine ${i + 1}`}>
                              <MedicineIcon dose={m.dose} />
                            </span>
                            {COLS.map((c) => (
                              <input
                                key={c.key}
                                aria-label={`${c.label} for medicine ${i + 1}`}
                                className={cn('cell-input', c.mono && 'font-mono text-xs', c.key === 'name' && 'font-medium')}
                                value={m[c.key] as string}
                                placeholder={c.placeholder}
                                onChange={(e) =>
                                  setMed(i, c.key === 'name' ? { name: e.target.value, unclear: false } : { [c.key]: e.target.value })
                                }
                              />
                            ))}
                            <button
                              type="button"
                              onClick={() => removeMed(i)}
                              aria-label={`Remove medicine ${i + 1}`}
                              className="flex h-8 w-8 items-center justify-center rounded-md text-soft transition-colors hover:bg-danger-soft hover:text-danger"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                          {(m.frequency || m.timing) && (
                            <div className="flex items-center gap-2 px-9 pb-2">
                              <DoseSchedule frequency={m.frequency} timing={m.timing} />
                            </div>
                          )}
                          {(m.unclear || rowWarnings.length > 0) && (
                            <div className="flex flex-wrap items-center gap-2 px-10 pb-2.5">
                              {m.unclear && (
                                <Badge variant="warn">
                                  <AlertTriangle /> Please check
                                </Badge>
                              )}
                              {m.unclear && (
                                <span className="text-xs text-warn">Shown as heard, not guessed.</span>
                              )}
                              {m.unclear && (
                                <button
                                  type="button"
                                  onClick={() => setMed(i, { unclear: false })}
                                  className="rounded-md border border-warn/40 px-2 py-0.5 text-[11px] font-medium text-warn hover:bg-warn-soft"
                                >
                                  Mark as checked
                                </button>
                              )}
                              {rowWarnings.map((w, k) => (
                                <span key={k} className={cn('flex items-center gap-1 text-xs', w.level === 'danger' ? 'text-danger' : 'text-warn')}>
                                  <ShieldAlert className="size-3.5" /> {w.message}
                                </span>
                              ))}
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </div>
            )}
          </div>

          {general.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {general.map((w, i) => (
                <li
                  key={i}
                  className={cn(
                    'flex items-start gap-2 rounded-lg px-3 py-2 text-[13px]',
                    w.level === 'danger' ? 'bg-danger-soft text-danger' : 'bg-warn-soft text-warn',
                  )}
                >
                  <ShieldAlert className="mt-0.5 size-4 shrink-0" /> {w.message}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Advice + follow-up */}
        <section className="grid grid-cols-6 gap-3">
          <label className="col-span-6 sm:col-span-3">
            <span className="label mb-1.5 block">Advice</span>
            <Textarea rows={3} value={rx.advice} onChange={(e) => onChange({ ...rx, advice: e.target.value })} placeholder="Rest, fluids, diet" />
          </label>
          <div className="col-span-6 space-y-3 sm:col-span-3">
            <label className="block">
              <span className="label mb-1.5 block">Follow-up</span>
              <Input value={rx.followUp} onChange={(e) => onChange({ ...rx, followUp: e.target.value })} placeholder="After 5 days" />
            </label>
            <label className="block">
              <span className="label mb-1.5 flex items-center gap-1.5">
                <CalendarDays className="size-3" /> Follow-up date
              </span>
              <Input
                type="date"
                className="font-mono"
                value={rx.followUpDate}
                onChange={(e) => onChange({ ...rx, followUpDate: e.target.value })}
              />
            </label>
          </div>
        </section>
      </CardContent>
    </Card>
  );
}
