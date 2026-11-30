import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Building2, ChevronRight, Save, Search, Stethoscope, Users } from 'lucide-react';
import { api, type PatientSummary, type Prescription, type Settings } from '@/lib/api';
import { MedicineIcon, PrescriptionArt } from '@/components/Medical';
import { VisitDots } from '@/components/Insights';
import { Badge, Card, CardContent, CardHeader, CardTitle, EmptyState, Input, Skeleton } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { initials, relativeDay } from '@/lib/utils';

export function Patients({ refreshKey, onOpen }: { refreshKey: number; onOpen: (name: string) => void }) {
  const [items, setItems] = useState<PatientSummary[] | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [latest, setLatest] = useState<Record<string, Prescription>>({});

  useEffect(() => {
    api
      .patients()
      .then((r) => setItems(r.items))
      .catch((e) => setError(e.message));
    // The list is newest first, so the first prescription seen per patient is the last visit.
    api
      .list('', 500)
      .then((r) => {
        const map: Record<string, Prescription> = {};
        for (const rx of r.items) {
          const key = rx.patient.name.trim().toLowerCase();
          if (key && !map[key]) map[key] = rx;
        }
        setLatest(map);
      })
      .catch(() => {});
  }, [refreshKey]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (items || []).filter((p) => !q || p.name.toLowerCase().includes(q));
  }, [items, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Patients</h1>
          <p className="mt-1 text-sm text-soft">
            Open a patient to see their last visit.
            {items && items.length > 0 && (
              <span className="ml-2 font-mono text-xs">
                {shown.length}/{items.length}
              </span>
            )}
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-soft" />
          <Input
            className="pl-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by name"
            aria-label="Filter patients by name"
          />
        </div>
      </div>
      {error ? (
        <Card>
          <EmptyState icon={<Users />} title="Could not load patients" body={error} />
        </Card>
      ) : items === null ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-40 w-full rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <PrescriptionArt />
            <p className="mt-4 text-sm font-semibold text-ink">No patients yet</p>
            <p className="mt-1 max-w-xs text-[13px] leading-relaxed text-soft">Patients are added when you confirm their first prescription.</p>
          </div>
        </Card>
      ) : shown.length === 0 ? (
        <Card>
          <EmptyState icon={<Users />} title={`No patient matches "${query}"`} body="Check the spelling or clear the filter." />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((p, idx) => {
            const last = latest[p.name.trim().toLowerCase()];
            const meds = last?.medicines.filter((m) => m.name.trim()) || [];
            return (
              <motion.button
                key={p.name}
                type="button"
                onClick={() => onOpen(p.name)}
                className="group min-w-0 rounded-xl text-left"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.3) }}
                whileHover={{ y: -2 }}
                aria-label={`Open last visit for ${p.name}`}
              >
                <Card className="flex h-full flex-col p-5 transition-[border-color,box-shadow] duration-200 group-hover:border-accent/50 group-hover:shadow-pop">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent">
                      {initials(p.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold tracking-tight">{p.name}</span>
                      <span className="font-mono text-xs text-soft">
                        {[p.age ? `${p.age}y` : '', p.gender].filter(Boolean).join(' ') || 'Age not recorded'}
                      </span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-soft transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-accent" />
                  </div>

                  <div className="mt-4">
                    <p className="label mb-1">Last visit</p>
                    <p className="truncate text-[13px] text-ink">{last ? last.complaints || last.diagnosis || 'No complaint recorded' : 'Loading'}</p>
                  </div>

                  {meds.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {meds.slice(0, 3).map((m, i) => (
                        <Badge key={i}>
                          <MedicineIcon dose={m.dose} className="size-3" />
                          {m.name}
                        </Badge>
                      ))}
                      {meds.length > 3 && <Badge variant="outline">+{meds.length - 3}</Badge>}
                    </div>
                  )}

                  <div className="mt-auto pt-4">
                    <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
                      <span className="flex items-center gap-2 text-xs text-soft">
                        <VisitDots visits={p.visits} />
                        <span className="font-mono">
                          {p.visits} {p.visits === 1 ? 'visit' : 'visits'}
                        </span>
                      </span>
                      <span className="whitespace-nowrap text-xs text-soft">{relativeDay(p.lastVisit)}</span>
                    </div>
                  </div>
                </Card>
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const FIELDS: { key: keyof Settings; label: string; group: 'doctor' | 'clinic' }[] = [
  { key: 'doctorName', label: 'Doctor name', group: 'doctor' },
  { key: 'qualification', label: 'Qualification', group: 'doctor' },
  { key: 'regNo', label: 'Registration number', group: 'doctor' },
  { key: 'clinicName', label: 'Clinic name', group: 'clinic' },
  { key: 'clinicAddress', label: 'Address', group: 'clinic' },
  { key: 'clinicPhone', label: 'Phone', group: 'clinic' },
];

export function SettingsPage({ settings, onSaved }: { settings: Settings | null; onSaved: (s: Settings) => void }) {
  const [form, setForm] = useState<Settings | null>(settings);
  const [saving, setSaving] = useState(false);
  useEffect(() => setForm(settings), [settings]);

  const save = async () => {
    if (!form) return;
    setSaving(true);
    try {
      const res = await api.saveSettings(form);
      onSaved(res);
      toast.success('Settings saved', { description: 'The letterhead now uses these details.' });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const group = (g: 'doctor' | 'clinic', title: string, icon: React.ReactNode) => (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2.5 [&_svg]:size-4 [&_svg]:text-accent">
          {icon}
          <CardTitle>{title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        {FIELDS.filter((f) => f.group === g).map((f) => (
          <label key={f.key} className={f.key === 'clinicAddress' ? 'sm:col-span-2' : ''}>
            <span className="label mb-1.5 block">{f.label}</span>
            {form ? (
              <Input value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
            ) : (
              <Skeleton className="h-10 w-full" />
            )}
          </label>
        ))}
      </CardContent>
    </Card>
  );

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-soft">These details appear on the printed letterhead.</p>
      </div>
      {group('doctor', 'Doctor', <Stethoscope />)}
      {group('clinic', 'Clinic', <Building2 />)}
      <div className="flex justify-end">
        <Button variant="primary" onClick={save} disabled={!form || saving}>
          <Save /> {saving ? 'Saving' : 'Save settings'}
        </Button>
      </div>
    </div>
  );
}
