import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Building2, Save, Stethoscope, Users } from 'lucide-react';
import { api, type PatientSummary, type Settings } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, EmptyState, Input, Skeleton } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { initials, relativeDay } from '@/lib/utils';

export function Patients({ refreshKey, onOpen }: { refreshKey: number; onOpen: (name: string) => void }) {
  const [items, setItems] = useState<PatientSummary[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .patients()
      .then((r) => setItems(r.items))
      .catch((e) => setError(e.message));
  }, [refreshKey]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Patients</h1>
        <p className="mt-1 text-sm text-soft">Open a patient to see their last visit.</p>
      </div>
      {error ? (
        <Card>
          <EmptyState icon={<Users />} title="Could not load patients" body={error} />
        </Card>
      ) : items === null ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState icon={<Users />} title="No patients yet" body="Patients are added when you confirm their first prescription." />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((p) => (
            <button key={p.name} type="button" onClick={() => onOpen(p.name)} className="text-left">
              <Card className="flex items-center gap-4 p-5 transition-colors hover:border-accent/50">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent">
                  {initials(p.name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold tracking-tight">{p.name}</span>
                  <span className="font-mono text-xs text-soft">
                    {[p.age ? `${p.age}y` : '', p.gender].filter(Boolean).join(' ')} · {p.visits} {p.visits === 1 ? 'visit' : 'visits'}
                  </span>
                </span>
                <span className="whitespace-nowrap text-xs text-soft">{relativeDay(p.lastVisit)}</span>
              </Card>
            </button>
          ))}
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
