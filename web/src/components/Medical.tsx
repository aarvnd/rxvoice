import { Moon, Sun, Sunrise, Utensils } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ---------- Dose schedule: when in the day the medicine is taken ---------- */

export interface Schedule {
  slots: [boolean, boolean, boolean]; // morning, afternoon, night
  perDay: number | null;
  asNeeded: boolean;
  food: 'after' | 'before' | 'empty' | '';
}

/** Reads the editable frequency and timing text and works out the day schedule. */
export function scheduleFrom(frequency: string, timing: string): Schedule {
  const f = (frequency || '').toLowerCase();
  const t = (timing || '').toLowerCase();
  const food: Schedule['food'] = /empty|khali/.test(t) ? 'empty' : /before|pehle/.test(t) ? 'before' : /after|with food|baad/.test(t) ? 'after' : '';
  if (/need|sos|prn|zaroorat/.test(f)) return { slots: [false, false, false], perDay: null, asNeeded: true, food };

  let n: number | null = null;
  const digit = f.match(/(\d+)\s*times/);
  if (digit) n = parseInt(digit[1], 10);
  else if (/four|qid|qds/.test(f)) n = 4;
  else if (/three|thrice|tds|tid/.test(f)) n = 3;
  else if (/twice|two|\bbd\b|bid/.test(f)) n = 2;
  else if (/once|one|\bod\b|daily/.test(f)) n = 1;
  if (/week/.test(f)) n = null;

  const morning = /morning|subah/.test(t);
  const night = /night|evening|bed|raat|shaam/.test(t);
  const noon = /afternoon|dopahar/.test(t);

  let slots: Schedule['slots'] = [false, false, false];
  if (n === 1) slots = night && !morning ? [false, false, true] : noon ? [false, true, false] : [true, false, false];
  else if (n === 2) slots = [true, false, true];
  else if (n !== null && n >= 3) slots = [true, true, true];
  else if (morning || night || noon) slots = [morning, noon, night];
  return { slots, perDay: n, asNeeded: false, food };
}

const SLOT_META = [
  { label: 'Morning', hindi: 'सुबह', Icon: Sunrise },
  { label: 'Afternoon', hindi: 'दोपहर', Icon: Sun },
  { label: 'Night', hindi: 'रात', Icon: Moon },
];

const FOOD_LABEL: Record<string, { en: string; hi: string }> = {
  after: { en: 'After food', hi: 'खाने के बाद' },
  before: { en: 'Before food', hi: 'खाने से पहले' },
  empty: { en: 'Empty stomach', hi: 'खाली पेट' },
};

/** Three day-part markers (morning, afternoon, night), filled when a dose is due. */
export function DoseSchedule({
  frequency,
  timing,
  size = 'sm',
  hindi,
}: {
  frequency: string;
  timing: string;
  size?: 'sm' | 'lg';
  hindi?: boolean;
}) {
  const s = scheduleFrom(frequency, timing);
  const any = s.slots.some(Boolean);
  if (!any && !s.asNeeded) return null;
  const lg = size === 'lg';
  return (
    <div className="flex flex-wrap items-center gap-1.5" aria-label={`Schedule: ${frequency} ${timing}`}>
      {s.asNeeded ? (
        <span className="rounded-full border border-dashed border-line px-2 py-0.5 text-[11px] font-medium text-soft">When needed</span>
      ) : (
        SLOT_META.map(({ label, hindi: hi, Icon }, i) => (
          <span
            key={label}
            title={label}
            className={cn(
              'inline-flex items-center gap-1 rounded-full border font-medium transition-colors duration-300',
              lg ? 'h-9 px-3 text-[13px]' : 'h-6 px-2 text-[11px]',
              s.slots[i] ? 'border-transparent bg-accent text-accent-ink' : 'border-line text-soft/50',
            )}
          >
            <Icon className={lg ? 'size-4' : 'size-3'} />
            {lg && <span className={hindi ? 'font-hindi' : ''}>{hindi ? hi : label}</span>}
          </span>
        ))
      )}
      {s.perDay !== null && s.perDay >= 4 && <span className="font-mono text-[11px] text-soft">x{s.perDay}</span>}
      {s.food && (
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full bg-muted font-medium text-soft',
            lg ? 'h-9 px-3 text-[13px]' : 'h-6 px-2 text-[11px]',
            hindi && 'font-hindi',
          )}
        >
          <Utensils className={lg ? 'size-4' : 'size-3'} />
          {hindi ? FOOD_LABEL[s.food].hi : FOOD_LABEL[s.food].en}
        </span>
      )}
    </div>
  );
}

/* ---------- Medicine form icon (tablet, capsule, syrup, sachet, drops) ---------- */

export function MedicineIcon({ dose, className }: { dose: string; className?: string }) {
  const d = (dose || '').toLowerCase();
  const common = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, className: cn('size-4', className), 'aria-hidden': true };
  if (/ml|syrup|spoon|chammach/.test(d))
    return (
      <svg {...common}>
        <path d="M9 3h6v3l1.5 2.5V19a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V8.500L9 6V3z" />
        <path d="M7.500 13h9" />
      </svg>
    );
  if (/capsule/.test(d))
    return (
      <svg {...common}>
        <rect x="3" y="8.500" width="18" height="7" rx="3.500" transform="rotate(-35 12 12)" />
        <path d="M9.700 8.700l4.600 6.600" />
      </svg>
    );
  if (/drop|boond/.test(d))
    return (
      <svg {...common}>
        <path d="M12 3.500s6 6.200 6 10.500a6 6 0 0 1-12 0c0-4.300 6-10.500 6-10.500z" />
      </svg>
    );
  if (/sachet|puff|inhal/.test(d))
    return (
      <svg {...common}>
        <rect x="6" y="4" width="12" height="16" rx="1.500" />
        <path d="M6 8h12M10 13h4" />
      </svg>
    );
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="8" />
      <path d="M8.500 12h7" />
    </svg>
  );
}

/* ---------- Animated ECG trace ---------- */

export function EcgLine({ className, active = true }: { className?: string; active?: boolean }) {
  const beat = 'l8 0 l3 -5 l3 5 l6 0 l3 6 l4 -26 l4 34 l3 -14 l5 0 l4 -7 l5 7 l12 0';
  return (
    <svg viewBox="0 0 240 44" className={cn('h-8 w-40 text-accent', className)} fill="none" aria-hidden>
      <path d={`M0 24 ${beat} ${beat} ${beat} ${beat}`} stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.5" strokeLinejoin="round" />
      <path
        d={`M0 24 ${beat} ${beat} ${beat} ${beat}`}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
        strokeLinecap="round"
        className={active ? 'ecg-trace' : ''}
        pathLength={100}
      />
    </svg>
  );
}

/* ---------- Empty-state illustration: clipboard, stethoscope and pills ---------- */

export function PrescriptionArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 150" className={cn('h-36 w-auto', className)} fill="none" aria-hidden>
      {/* Clipboard */}
      <rect x="62" y="18" width="96" height="120" rx="10" className="fill-surface stroke-line" strokeWidth="1.5" />
      <rect x="92" y="10" width="36" height="16" rx="6" className="fill-muted stroke-line" strokeWidth="1.5" />
      <text x="76" y="56" fontFamily="Georgia, serif" fontSize="20" fontWeight="700" className="fill-accent">
        Rx
      </text>
      {[70, 86, 102, 118].map((y, i) => (
        <rect key={y} x="76" y={y} width={[64, 52, 60, 38][i]} height="5" rx="2.500" className="art-line fill-line" style={{ animationDelay: `${i * 0.35}s` }} />
      ))}
      <circle cx="146" cy="50" r="3" className="fill-accent" />
      <circle cx="146" cy="50" r="3" className="art-ping fill-accent" />

      {/* Stethoscope */}
      <g className="stroke-accent" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 34v20a14 14 0 0 0 28 0V34" />
        <path d="M32 68v16a20 20 0 0 0 20 20h2" />
        <circle cx="18" cy="31" r="2.500" className="fill-surface" />
        <circle cx="46" cy="31" r="2.500" className="fill-surface" />
      </g>
      <circle cx="58" cy="104" r="6.500" className="fill-accent-soft stroke-accent" strokeWidth="2.200" />

      {/* Pills */}
      <g className="art-float" style={{ transformOrigin: '184px 46px' }}>
        <rect x="166" y="38" width="38" height="16" rx="8" transform="rotate(-28 185 46)" className="fill-accent-soft stroke-accent" strokeWidth="1.800" />
        <path d="M181 37.500l8 17" className="stroke-accent" strokeWidth="1.800" />
      </g>
      <g className="art-float" style={{ animationDelay: '1.1s', transformOrigin: '186px 104px' }}>
        <circle cx="186" cy="104" r="11" className="fill-warn-soft stroke-warn" strokeWidth="1.800" />
        <path d="M180 104h12" className="stroke-warn" strokeWidth="1.800" strokeLinecap="round" />
      </g>
      <g className="art-float" style={{ animationDelay: '0.6s', transformOrigin: '30px 128px' }}>
        <path d="M30 116v24M18 128h24" className="stroke-accent" strokeOpacity="0.45" strokeWidth="5" strokeLinecap="round" />
      </g>
    </svg>
  );
}
