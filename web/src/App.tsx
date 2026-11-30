import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Toaster, toast } from 'sonner';
import { motion } from 'framer-motion';
import { FilePlus2, History as HistoryIcon, Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Settings as SettingsIcon, Sun, Users } from 'lucide-react';
import { api, type Health, type PatientSummary, type Prescription, type Settings } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Kbd, Skeleton } from '@/components/ui/primitives';
import { Sheet, SheetContent, Tip, TooltipProvider } from '@/components/ui/overlays';
import { CommandPalette } from '@/components/CommandPalette';
import { PrintSheet } from '@/components/PrintSheet';
import { RxDetail } from '@/components/RxDetail';
import { NewPrescription, emptyDraft, type Draft } from '@/pages/NewPrescription';
import { History } from '@/pages/History';
import { Patients, SettingsPage } from '@/pages/Patients';
import { useTts } from '@/hooks/useTts';
import { PulseCard } from '@/components/Illustrations';
import { InfoTip } from '@/components/InfoTip';
import { cn } from '@/lib/utils';

export type Page = 'new' | 'history' | 'patients' | 'settings';

const NAV: { id: Page; label: string; icon: typeof FilePlus2 }[] = [
  { id: 'new', label: 'New Prescription', icon: FilePlus2 },
  { id: 'history', label: 'History', icon: HistoryIcon },
  { id: 'patients', label: 'Patients', icon: Users },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

function pageFromHash(): Page {
  const h = window.location.hash.replace('#/', '').replace('#', '');
  return (['new', 'history', 'patients', 'settings'] as Page[]).includes(h as Page) ? (h as Page) : 'new';
}

export default function App() {
  const [page, setPage] = useState<Page>(pageFromHash);
  const [dark, setDark] = useState(() => localStorage.getItem('rxvoice-theme') === 'dark');
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('rxvoice-sidebar') === 'collapsed');
  const [mobileNav, setMobileNav] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [health, setHealth] = useState<Health | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [draft, setDraftState] = useState<Draft>(emptyDraft);
  const [refreshKey, setRefreshKey] = useState(0);
  const [printRx, setPrintRx] = useState<Prescription | null>(null);
  const [lastVisit, setLastVisit] = useState<Prescription | null>(null);
  const [historyQuery, setHistoryQuery] = useState('');
  const [serverDown, setServerDown] = useState(false);
  const tts = useTts();

  const setDraft = useCallback((updater: (d: Draft) => Draft) => setDraftState(updater), []);

  const navigate = useCallback((p: Page) => {
    setPage(p);
    setMobileNav(false);
    window.location.hash = `/${p}`;
  }, []);

  useEffect(() => {
    const onHash = () => setPage(pageFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('rxvoice-theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    localStorage.setItem('rxvoice-sidebar', collapsed ? 'collapsed' : 'open');
  }, [collapsed]);

  useEffect(() => {
    api.health().then(setHealth).catch(() => setServerDown(true));
    api.settings().then(setSettings).catch(() => {});
  }, []);

  useEffect(() => {
    api.patients().then((r) => setPatients(r.items)).catch(() => {});
  }, [refreshKey]);

  // Cmd/Ctrl+K opens the command palette.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const print = useCallback((rx: Prescription) => {
    if (typeof window.print !== 'function') {
      toast.error('This browser cannot print. Use Share to send the prescription instead.');
      return;
    }
    // Render the letterhead first, then print inside the same click so no browser blocks it.
    flushSync(() => setPrintRx(rx));
    window.print();
  }, []);

  const openLastVisit = useCallback(
    async (name: string) => {
      if (!name) {
        setHistoryQuery('');
        navigate('history');
        return;
      }
      try {
        const rx = await api.last(name);
        setLastVisit(rx);
      } catch {
        toast.error(`No earlier prescription found for "${name}"`);
        setHistoryQuery(name);
        navigate('history');
      }
    },
    [navigate],
  );

  const repeat = useCallback(
    (rx: Prescription) => {
      const { id: _id, createdAt: _c, confirmed: _f, ...rest } = rx;
      setDraftState({
        transcript: '',
        rx: { ...rest, followUpDate: '', medicines: rest.medicines.map((m) => ({ ...m, unclear: false })) },
        warnings: [],
        saved: null,
      });
      setLastVisit(null);
      navigate('new');
      toast.success(`Repeated last prescription for ${rx.patient.name}`, { description: 'Review it and confirm to save as a new visit.' });
    },
    [navigate],
  );

  const read = useCallback(
    async (rx: Prescription) => {
      try {
        const res = await api.instructions(rx, 'hi');
        const out = tts.speak(res.lines?.length ? res.lines : [res.text], 'hi');
        if (!out.ok) toast.error('This browser cannot read aloud.');
        else toast.message('Reading to patient in Hindi', { description: res.lines?.[1] || res.text.slice(0, 90) });
      } catch (e) {
        toast.error((e as Error).message);
      }
    },
    [tts],
  );

  const sidebarW = collapsed ? '72px' : '248px';

  const nav = (compact: boolean) => (
    <nav className="flex flex-col gap-1 p-3" aria-label="Main">
      {NAV.map((n) => {
        const active = page === n.id;
        const item = (
          <button
            key={n.id}
            type="button"
            onClick={() => navigate(n.id)}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
              active ? 'text-accent' : 'text-soft hover:bg-muted hover:text-ink',
              compact && 'justify-center px-0',
            )}
          >
            {active && <motion.span layoutId={compact ? 'nav-c' : 'nav'} className="absolute inset-0 rounded-lg bg-accent-soft" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <n.icon className="relative size-[18px] shrink-0" />
            {!compact && <span className="relative">{n.label}</span>}
          </button>
        );
        return compact ? (
          <Tip key={n.id} label={n.label}>
            {item}
          </Tip>
        ) : (
          item
        );
      })}
    </nav>
  );

  const brand = (compact: boolean) => (
    <div className={cn('flex h-16 items-center gap-3 border-b border-line px-5', compact && 'justify-center px-0')}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent font-serif text-base font-bold text-accent-ink">Rx</span>
      {!compact && (
        <span>
          <span className="block text-[15px] font-semibold leading-tight tracking-tight">RxVoice</span>
          <span className="block text-[11px] text-soft">Voice-first prescriptions</span>
        </span>
      )}
    </div>
  );

  return (
    <TooltipProvider>
      <div className="app-shell min-h-screen" style={{ ['--sidebar-w' as string]: sidebarW }}>
        {/* Desktop sidebar */}
        <aside
          className="fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line bg-surface transition-[width] duration-200 lg:flex"
          style={{ width: sidebarW }}
        >
          {brand(collapsed)}
          {nav(collapsed)}
          <div className="mt-auto">{!collapsed && <PulseCard />}</div>
          <div className="border-t border-line p-3">
            {!collapsed && (
              <p className="mb-3 flex items-center gap-1.5 px-2 text-[11px] text-soft">
                Doctor confirms every prescription
                <InfoTip label="Safety note" side="top">
                  The doctor reads and confirms every prescription before it is saved, printed or read aloud. RxVoice is a writing aid, not a medical device.
                </InfoTip>
              </p>
            )}
            <Button
              variant="ghost"
              size={collapsed ? 'icon' : 'sm'}
              className={cn(!collapsed && 'w-full justify-start')}
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
              {!collapsed && 'Collapse'}
            </Button>
          </div>
        </aside>

        {/* Mobile nav */}
        <Sheet open={mobileNav} onOpenChange={setMobileNav}>
          <SheetContent title="RxVoice" side="left" className="w-[280px]">
            {nav(false)}
          </SheetContent>
        </Sheet>

        <div className="lg:pl-[var(--sidebar-w)] lg:transition-[padding] lg:duration-200">
          {/* Top bar */}
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-bg/90 px-4 backdrop-blur sm:px-8">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileNav(true)} aria-label="Open menu">
              <Menu />
            </Button>
            <div className="min-w-0">
              {settings ? (
                <>
                  <p className="truncate text-sm font-semibold tracking-tight">{settings.clinicName}</p>
                  <p className="truncate text-xs text-soft">{settings.doctorName}</p>
                </>
              ) : (
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="ml-auto flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] text-soft transition-colors hover:text-ink sm:w-64"
              aria-label="Open command palette"
            >
              <Search className="size-4" />
              <span className="hidden flex-1 truncate whitespace-nowrap text-left sm:block">Search patients</span>
              <span className="hidden sm:block">
                <Kbd>Ctrl K</Kbd>
              </span>
            </button>
            <Tip label={dark ? 'Light mode' : 'Dark mode'}>
              <Button variant="ghost" size="icon" onClick={() => setDark((v) => !v)} aria-label="Toggle theme">
                {dark ? <Sun /> : <Moon />}
              </Button>
            </Tip>
          </header>

          {serverDown && (
            <div role="alert" className="border-b border-danger/30 bg-danger-soft px-4 py-2 text-center text-[13px] text-danger sm:px-8">
              Cannot reach the RxVoice server. Start it with docker compose up --build and reload.
            </div>
          )}

          <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-8 sm:py-8">
            <div key={page} className="page-enter">
                {page === 'new' && (
                  <NewPrescription
                    draft={draft}
                    setDraft={setDraft}
                    health={health}
                    settings={settings}
                    onPrint={print}
                    onLastVisit={openLastVisit}
                    onSaved={() => setRefreshKey((k) => k + 1)}
                  />
                )}
                {page === 'history' && (
                  <History
                    refreshKey={refreshKey}
                    initialQuery={historyQuery}
                    onPrint={print}
                    onRepeat={repeat}
                    onRead={read}
                    onNew={() => navigate('new')}
                  />
                )}
                {page === 'patients' && <Patients refreshKey={refreshKey} onOpen={openLastVisit} />}
                {page === 'settings' && <SettingsPage settings={settings} onSaved={setSettings} />}
            </div>
          </main>
        </div>

        {/* Last visit quick view */}
        <Sheet open={!!lastVisit} onOpenChange={(v) => !v && setLastVisit(null)}>
          <SheetContent title="Last visit">
            <div className="p-5">
              {lastVisit && (
                <>
                  <RxDetail rx={lastVisit} onPrint={print} onRepeat={repeat} onRead={read} />
                  <button
                    type="button"
                    className="mt-5 text-[13px] font-medium text-accent hover:underline"
                    onClick={() => {
                      setHistoryQuery(lastVisit.patient.name);
                      setLastVisit(null);
                      navigate('history');
                    }}
                  >
                    See all visits for {lastVisit.patient.name}
                  </button>
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>

        <CommandPalette
          open={paletteOpen}
          onOpenChange={setPaletteOpen}
          patients={patients}
          dark={dark}
          onNavigate={navigate}
          onLastVisit={openLastVisit}
          onToggleTheme={() => setDark((v) => !v)}
        />
        <Toaster position="top-right" theme={dark ? 'dark' : 'light'} toastOptions={{ style: { fontFamily: 'Inter, sans-serif' } }} />
      </div>
      <PrintSheet rx={printRx} settings={settings} />
    </TooltipProvider>
  );
}
