import { Command } from 'cmdk';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { FilePlus2, History, Moon, Search, Settings as SettingsIcon, Sun, User, Users } from 'lucide-react';
import type { PatientSummary } from '@/lib/api';
import type { Page } from '@/App';

const itemClass =
  'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-ink outline-none data-[selected=true]:bg-muted [&_svg]:size-4 [&_svg]:text-soft';

export function CommandPalette({
  open,
  onOpenChange,
  patients,
  dark,
  onNavigate,
  onLastVisit,
  onToggleTheme,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  patients: PatientSummary[];
  dark: boolean;
  onNavigate: (p: Page) => void;
  onLastVisit: (name: string) => void;
  onToggleTheme: () => void;
}) {
  const run = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[18vh] z-50 w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border border-line bg-surface shadow-pop outline-none"
        >
          <DialogPrimitive.Title className="sr-only">Command palette</DialogPrimitive.Title>
          <Command label="Command palette" loop>
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="size-4 text-soft" />
              <Command.Input
                autoFocus
                placeholder="Search patients or type a command"
                className="h-12 w-full bg-transparent text-sm text-ink outline-none placeholder:text-soft/70"
              />
            </div>
            <Command.List className="scroll-thin max-h-[52vh] overflow-y-auto p-2">
              <Command.Empty className="px-3 py-8 text-center text-sm text-soft">No match. Try a patient name.</Command.Empty>
              <Command.Group heading="Actions" className="[&_[cmdk-group-heading]]:label [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2">
                <Command.Item className={itemClass} onSelect={() => run(() => onNavigate('new'))}>
                  <FilePlus2 /> New prescription
                </Command.Item>
                <Command.Item className={itemClass} onSelect={() => run(() => onNavigate('history'))}>
                  <History /> Open history
                </Command.Item>
                <Command.Item className={itemClass} onSelect={() => run(() => onNavigate('patients'))}>
                  <Users /> Patients
                </Command.Item>
                <Command.Item className={itemClass} onSelect={() => run(() => onNavigate('settings'))}>
                  <SettingsIcon /> Clinic settings
                </Command.Item>
                <Command.Item className={itemClass} onSelect={() => run(onToggleTheme)}>
                  {dark ? <Sun /> : <Moon />} Switch to {dark ? 'light' : 'dark'} mode
                </Command.Item>
              </Command.Group>
              {patients.length > 0 && (
                <Command.Group
                  heading="Last prescription for"
                  className="[&_[cmdk-group-heading]]:label [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2"
                >
                  {patients.map((p) => (
                    <Command.Item
                      key={p.name}
                      value={`last prescription for ${p.name}`}
                      className={itemClass}
                      onSelect={() => run(() => onLastVisit(p.name))}
                    >
                      <User />
                      <span className="flex-1">{p.name}</span>
                      <span className="font-mono text-xs text-soft">
                        {p.visits} {p.visits === 1 ? 'visit' : 'visits'}
                      </span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
            </Command.List>
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
