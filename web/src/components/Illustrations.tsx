import { ArrowRight } from 'lucide-react';
import { InfoTip } from '@/components/InfoTip';

// Hand-drawn SVG scenes that explain the flow: doctor speaks, prescription is written, patient hears it.

function DoctorScene() {
  return (
    <svg viewBox="0 0 120 84" className="h-[84px] w-[120px] shrink-0" fill="none" aria-hidden>
      <rect x="2" y="6" width="116" height="76" rx="12" className="fill-accent-soft" />
      {/* Doctor */}
      <path d="M22 82V66c0-9 8-15 18-15s18 6 18 15v16z" className="fill-surface stroke-line" strokeWidth="1.5" />
      <path d="M36 51l4 9 4-9" className="stroke-accent" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="40" cy="36" r="12" fill="#e9b996" />
      <path d="M28 34c0-8 5-13 12-13s12 5 12 12c-4-1-7-4-9-7-3 4-9 7-15 8z" fill="#2c2a33" />
      <circle cx="36" cy="38" r="1.200" fill="#2c2a33" />
      <circle cx="45" cy="38" r="1.200" fill="#2c2a33" />
      <path d="M37 43c2 2 5 2 7 0" stroke="#a9552f" strokeWidth="1.500" strokeLinecap="round" />
      {/* Stethoscope */}
      <path d="M31 56v8a7 7 0 0 0 14 0" className="stroke-accent" strokeWidth="2" strokeLinecap="round" />
      <circle cx="45" cy="64" r="3" className="fill-accent" />
      {/* Voice waves */}
      <g className="stroke-accent" strokeWidth="2.200" strokeLinecap="round">
        <path d="M64 34c3 3 3 9 0 12" className="wave wave-1" />
        <path d="M72 29c6 6 6 16 0 22" className="wave wave-2" />
        <path d="M80 24c9 9 9 23 0 32" className="wave wave-3" />
      </g>
      {/* Mic */}
      <rect x="95" y="28" width="10" height="18" rx="5" className="fill-accent" />
      <path d="M91 42a9 9 0 0 0 18 0M100 51v6" className="stroke-accent" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function PrescriptionScene() {
  return (
    <svg viewBox="0 0 120 84" className="h-[84px] w-[120px] shrink-0" fill="none" aria-hidden>
      <rect x="2" y="6" width="116" height="76" rx="12" className="fill-accent-soft" />
      <rect x="30" y="12" width="52" height="66" rx="6" className="fill-surface stroke-line" strokeWidth="1.500" />
      <text x="37" y="30" fontFamily="Georgia, serif" fontSize="13" fontWeight="700" className="fill-accent">
        Rx
      </text>
      {[38, 47, 56, 65].map((y, i) => (
        <g key={y}>
          <circle cx="39" cy={y + 2} r="2.200" className={i === 2 ? 'fill-warn' : 'fill-accent'} />
          <rect x="45" y={y} width={[30, 24, 28, 18][i]} height="4" rx="2" className="art-line fill-line" style={{ animationDelay: `${i * 0.3}s` }} />
        </g>
      ))}
      {/* Confirm tick */}
      <circle cx="88" cy="62" r="12" className="fill-accent" />
      <path d="M82.500 62.500l4 4 7-8.500" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" />
      {/* Capsule */}
      <g className="art-float" style={{ transformOrigin: '96px 24px' }}>
        <rect x="84" y="18" width="24" height="11" rx="5.500" transform="rotate(-24 96 23)" className="fill-surface stroke-accent" strokeWidth="1.800" />
        <path d="M94 17l4 13" className="stroke-accent" strokeWidth="1.800" />
      </g>
    </svg>
  );
}

function PatientScene() {
  return (
    <svg viewBox="0 0 120 84" className="h-[84px] w-[120px] shrink-0" fill="none" aria-hidden>
      <rect x="2" y="6" width="116" height="76" rx="12" className="fill-accent-soft" />
      {/* Speaker */}
      <path d="M14 38h7l9-7v26l-9-7h-7z" className="fill-accent" />
      <g className="stroke-accent" strokeWidth="2.200" strokeLinecap="round">
        <path d="M36 37c3 3 3 11 0 14" className="wave wave-1" />
        <path d="M43 32c6 6 6 18 0 24" className="wave wave-2" />
      </g>
      {/* Patient (elder, with shawl) */}
      <path d="M62 82V68c0-9 8-15 18-15s18 6 18 15v14z" fill="#d9774f" />
      <path d="M66 62c8 6 20 6 28 0" stroke="#f6d9a8" strokeWidth="3" strokeLinecap="round" />
      <circle cx="80" cy="38" r="12" fill="#d39a73" />
      <path d="M68 36c0-9 5-14 12-14s12 5 12 14c-3-5-7-8-12-8s-9 3-12 8z" fill="#d7d7dc" />
      <circle cx="76" cy="40" r="1.200" fill="#2c2a33" />
      <circle cx="85" cy="40" r="1.200" fill="#2c2a33" />
      <path d="M76 45c3 2.500 6 2.500 9 0" stroke="#8a4a2a" strokeWidth="1.500" strokeLinecap="round" />
      <circle cx="80" cy="33.500" r="1.300" fill="#c0392b" />
      {/* Day-part chips */}
      <circle cx="104" cy="22" r="7" className="fill-surface stroke-accent" strokeWidth="1.500" />
      <circle cx="104" cy="22" r="2.600" className="fill-warn" />
      <circle cx="104" cy="42" r="7" className="fill-accent" />
      <path d="M106.500 44.500a4 4 0 0 1-4.500-5.500 4 4 0 1 0 4.500 5.500z" fill="#fff" />
    </svg>
  );
}

const STEPS = [
  { Scene: DoctorScene, title: 'Doctor speaks', hindi: 'डॉक्टर बोलते हैं', body: 'Dictate in English, Hindi or Hinglish while examining.' },
  { Scene: PrescriptionScene, title: 'Prescription is written', hindi: 'पर्चा तैयार', body: 'A clean, checked prescription the doctor confirms.' },
  { Scene: PatientScene, title: 'Patient hears it', hindi: 'मरीज़ सुनता है', body: 'Read aloud in simple Hindi, with morning and night icons.' },
];

export function HowItWorks() {
  return (
    <section aria-label="How RxVoice works" className="mb-6 hidden rounded-xl border border-line bg-surface p-3 shadow-card md:block">
      <ol className="grid grid-cols-3 items-center gap-2">
        {STEPS.map(({ Scene, title, hindi, body }, i) => (
          <li key={title} className="flex min-w-0 items-center gap-3">
            <Scene />
            <div className="min-w-0 flex-1">
              <p className="label flex items-center gap-1.5 text-accent">
                Step {i + 1}
                <InfoTip label={title} align={i === 2 ? 'end' : 'start'}>
                  {body}
                </InfoTip>
              </p>
              <p className="truncate text-sm font-semibold tracking-tight">{title}</p>
              <p className="truncate font-hindi text-xs text-soft">{hindi}</p>
            </div>
            {i < STEPS.length - 1 && <ArrowRight className="hidden size-4 shrink-0 text-line lg:block" aria-hidden />}
          </li>
        ))}
      </ol>
    </section>
  );
}

// Small heartbeat card for the sidebar.
export function PulseCard() {
  return (
    <div className="mx-3 mb-3 overflow-hidden rounded-xl border border-line bg-accent-soft p-3">
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 24 24" className="heart size-5 text-pulse" fill="currentColor" aria-hidden>
          <path d="M12 21s-7.500-4.600-9.800-9.300C.600 8.300 2.300 4.500 6 4.500c2.200 0 3.800 1.200 4.700 2.600l1.300 2 1.300-2c.900-1.400 2.500-2.600 4.700-2.600 3.700 0 5.400 3.800 3.800 7.200C19.500 16.400 12 21 12 21z" />
        </svg>
        <span className="text-xs font-semibold text-ink">Clear prescriptions save lives</span>
      </div>
      <svg viewBox="0 0 200 30" className="mt-2 h-6 w-full text-pulse" fill="none" aria-hidden>
        <path
          d="M0 16h34l5-6 6 6h12l5 9 6-24 6 26 5-11h14l6-6 6 6h30l5 9 6-24 6 26 5-11h28"
          stroke="currentColor"
          strokeWidth="1.800"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={100}
          className="ecg-trace"
        />
      </svg>
    </div>
  );
}
