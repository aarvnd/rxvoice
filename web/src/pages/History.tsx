import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ClipboardList, Clock, Search, Users } from 'lucide-react';
import { api, type Prescription, type Stats } from '@/lib/api';
import { Badge, Card, Input, Skeleton, Table, Td, Th } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/overlays';
import { NumberTicker } from '@/components/NumberTicker';
import { RxDetail } from '@/components/RxDetail';
import { EcgLine, MedicineIcon, PrescriptionArt } from '@/components/Medical';
import { MostPrescribed, VisitsWeek } from '@/components/Insights';
import { InfoTip } from '@/components/InfoTip';
import { formatDate, initials, relativeDay } from '@/lib/utils';

type Range = 'all' | 'today' | 'week';

function StatTile({ icon, label, value, unit, decimals }: { icon: React.ReactNode; label: string; value: number; unit?: string; decimals?: number }) {
  return (
    <Card className="relative flex min-w-0 items-center gap-4 overflow-hidden p-5">
      <EcgLine className="pointer-events-none absolute -bottom-1 right-2 h-9 w-36 opacity-40" active={false} />
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent [&_svg]:size-5">{icon}</div>
      <div className="relative min-w-0">
        <p className="label">{label}</p>
        <p className="mt-0.5 text-2xl font-semibold tracking-tight">
          <NumberTicker value={value} decimals={decimals} />
          {unit && <span className="ml-1 text-sm font-normal text-soft">{unit}</span>}
        </p>
      </div>
    </Card>
  );
}

export function History({
  refreshKey,
  initialQuery,
  onPrint,
  onRepeat,
  onRead,
  onNew,
}: {
  refreshKey: number;
  initialQuery: string;
  onPrint: (rx: Prescription) => void;
  onRepeat: (rx: Prescription) => void;
  onRead: (rx: Prescription) => void;
  onNew: () => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [range, setRange] = useState<Range>('all');
  const [view, setView] = useState<'table' | 'timeline'>('table');
  const [items, setItems] = useState<Prescription[] | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<string>('');
  const [all, setAll] = useState<Prescription[]>([]);

  // Unfiltered list for the insight cards, independent of the search box.
  useEffect(() => {
    api.list('', 500).then((r) => setAll(r.items)).catch(() => {});
  }, [refreshKey]);

  useEffect(() => setQuery(initialQuery), [initialQuery]);

  useEffect(() => {
    api.stats().then(setStats).catch(() => {});
  }, [refreshKey]);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      api
        .list(query.trim())
        .then((r) => {
          if (!alive) return;
          setItems(r.items);
          setError('');
        })
        .catch((e) => alive && setError(e.message));
    }, 180);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [query, refreshKey]);

  const filtered = useMemo(() => {
    if (!items) return [];
    if (range === 'all') return items;
    const now = new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const cutoff = range === 'today' ? startToday : startToday - 6 * 86400000;
    return items.filter((i) => new Date(i.createdAt || 0).getTime() >= cutoff);
  }, [items, range]);

  // Timeline shows one patient: the selected one, or the first match.
  const timelinePatient = selected || filtered[0]?.patient.name || '';
  const visits = filtered.filter((i) => i.patient.name.toLowerCase() === timelinePatient.toLowerCase());
  const patientNames = Array.from(new Set(filtered.map((i) => i.patient.name)));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">History</h1>
        <p className="mt-1 text-sm text-soft">Every confirmed prescription, searchable by patient.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile icon={<ClipboardList />} label="Prescriptions today" value={stats?.today ?? 0} />
        <StatTile icon={<Users />} label="Total patients" value={stats?.totalPatients ?? 0} />
        <StatTile icon={<Clock />} label="Estimated time saved" value={stats?.avgMinutesSaved ?? 0} unit="min per patient" decimals={1} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <MostPrescribed items={all} />
        <VisitsWeek items={all} />
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-soft" />
            <Input
              className="pl-9"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setSelected(''); }}
              placeholder="Search by patient name"
              aria-label="Search by patient name"
            />
          </div>
          <Tabs value={range} onValueChange={(v) => setRange(v as Range)}>
            <TabsList aria-label="Date filter">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="today">Today</TabsTrigger>
              <TabsTrigger value="week">7 days</TabsTrigger>
            </TabsList>
          </Tabs>
          <Tabs value={view} onValueChange={(v) => setView(v as 'table' | 'timeline')}>
            <TabsList aria-label="View">
              <TabsTrigger value="table">Table</TabsTrigger>
              <TabsTrigger value="timeline">Timeline</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {error ? (
          <div className="flex flex-col items-center px-6 py-10 text-center" role="alert">
            <PrescriptionArt className="opacity-60" />
            <p className="mt-4 text-sm font-semibold text-ink">Could not load history</p>
            <p className="mt-1 max-w-xs text-[13px] leading-relaxed text-soft">{error}</p>
          </div>
        ) : items === null ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <PrescriptionArt />
            <p className="mt-4 text-sm font-semibold text-ink">{query ? `No prescriptions for "${query}"` : 'No prescriptions yet'}</p>
            <p className="mt-1 max-w-xs text-[13px] leading-relaxed text-soft">
              {query ? 'Check the spelling or clear the search.' : 'Confirmed prescriptions appear here.'}
            </p>
            <div className="mt-4 flex gap-2">
              {query && (
                <Button size="sm" onClick={() => setQuery('')}>
                  Clear search
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={onNew}>
                New prescription
              </Button>
            </div>
          </div>
        ) : view === 'table' ? (
          <Table>
            <thead>
              <tr>
                <Th className="pl-5">Patient</Th>
                <Th>Complaints</Th>
                <Th>Medicines</Th>
                <Th>Date</Th>
                <Th className="pr-5 text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((rx) => (
                <tr key={rx.id} className="transition-colors hover:bg-muted/40">
                  <Td className="pl-5">
                    <button
                      type="button"
                      className="flex items-center gap-3 text-left"
                      onClick={() => { setSelected(rx.patient.name); setView('timeline'); }}
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-soft">
                        {initials(rx.patient.name)}
                      </span>
                      <span>
                        <span className="block whitespace-nowrap font-medium">{rx.patient.name}</span>
                        <span className="font-mono text-xs text-soft">
                          {[rx.patient.age ? `${rx.patient.age}y` : '', rx.patient.gender].filter(Boolean).join(' ')}
                        </span>
                      </span>
                    </button>
                  </Td>
                  <Td className="max-w-[220px] truncate text-soft">{rx.complaints || rx.diagnosis || '-'}</Td>
                  <Td>
                    <div className="flex max-w-[280px] flex-wrap gap-1">
                      {rx.medicines.slice(0, 3).map((m, i) => (
                        <Badge key={i}>
                          <MedicineIcon dose={m.dose} className="size-3" />
                          {m.name}
                        </Badge>
                      ))}
                      {rx.medicines.length > 3 && <Badge variant="outline">+{rx.medicines.length - 3}</Badge>}
                    </div>
                  </Td>
                  <Td className="whitespace-nowrap">
                    <span className="block">{relativeDay(rx.createdAt)}</span>
                    <span className="font-mono text-xs text-soft">{formatDate(rx.createdAt)}</span>
                  </Td>
                  <Td className="pr-5">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => onRepeat(rx)}>Repeat</Button>
                      <Button size="sm" variant="ghost" onClick={() => onPrint(rx)}>Print</Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <div className="grid gap-6 p-5 md:grid-cols-[200px_minmax(0,1fr)]">
            <div className="flex gap-2 overflow-x-auto md:flex-col md:overflow-visible">
              {patientNames.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setSelected(n)}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                    n === timelinePatient ? 'bg-accent-soft font-medium text-accent' : 'text-soft hover:bg-muted hover:text-ink'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <div>
              <p className="mb-4 text-[15px] font-semibold tracking-tight">
                {timelinePatient} <span className="font-normal text-soft">· {visits.length} {visits.length === 1 ? 'visit' : 'visits'}</span>
              </p>
              <ol className="relative space-y-6 border-l border-line pl-6">
                {visits.map((rx, i) => (
                  <motion.li
                    key={rx.id}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="relative"
                  >
                    <span className={`absolute -left-[31px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-surface ${i === 0 ? 'bg-accent' : 'bg-line'}`} />
                    {i === 0 && <p className="label mb-2 text-accent">Last visit</p>}
                    <RxDetail rx={rx} compact onPrint={onPrint} onRepeat={onRepeat} onRead={onRead} />
                  </motion.li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
