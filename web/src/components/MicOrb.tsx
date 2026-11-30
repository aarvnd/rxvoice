import { motion } from 'framer-motion';
import { Mic, Square } from 'lucide-react';
import { cn } from '@/lib/utils';

// The mic button. Rings scale with the real microphone level while recording.
export function MicOrb({
  listening,
  level,
  disabled,
  onToggle,
}: {
  listening: boolean;
  level: number;
  disabled?: boolean;
  onToggle: () => void;
}) {
  const rings = [0.9, 1.5, 2.2];
  return (
    <div className="relative my-2 flex h-56 w-56 items-center justify-center">
      {rings.map((mult, i) => (
        <motion.span
          key={i}
          aria-hidden
          className="absolute h-28 w-28 rounded-full border border-accent/40"
          animate={{
            scale: listening ? 1 + level * mult + 0.08 * (i + 1) : 1,
            opacity: listening ? Math.max(0.08, 0.5 - i * 0.14) : 0,
          }}
          transition={{ type: 'spring', stiffness: 180, damping: 18, mass: 0.6 }}
        />
      ))}
      {!listening && !disabled && <span aria-hidden className="breathe absolute h-36 w-36 rounded-full border border-accent/40" />}
      <span aria-hidden className="absolute h-44 w-44 rounded-full border border-line/70" />
      <span aria-hidden className="absolute h-[13.5rem] w-[13.5rem] rounded-full border border-line/40" />
      <motion.span
        aria-hidden
        className="absolute h-28 w-28 rounded-full bg-accent/10"
        animate={{ scale: listening ? 1.12 + level * 0.5 : 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 16 }}
      />
      <motion.button
        type="button"
        onClick={onToggle}
        disabled={disabled}
        aria-label={listening ? 'Stop dictation' : 'Tap and speak prescription'}
        aria-pressed={listening}
        whileHover={{ scale: disabled ? 1 : 1.03 }}
        whileTap={{ scale: 0.96 }}
        className={cn(
          'relative z-10 flex h-28 w-28 items-center justify-center rounded-full shadow-pop ring-8 ring-accent/10 transition-colors duration-200',
          listening ? 'bg-ink text-bg' : 'bg-accent text-accent-ink',
          disabled && 'cursor-not-allowed opacity-50',
        )}
      >
        <span className="absolute inset-[3px] rounded-full border border-white/15" aria-hidden />
        {listening ? <Square className="size-7 fill-current" /> : <Mic className="size-9" strokeWidth={1.75} />}
      </motion.button>
    </div>
  );
}

// Live frequency bars, mirrored around the centre line.
export function Waveform({ bars, active }: { bars: number[]; active: boolean }) {
  return (
    <div className="flex h-12 w-full items-center justify-center gap-[3px]" aria-hidden>
      {bars.map((v, i) => {
        const edge = 1 - Math.abs(i - bars.length / 2) / (bars.length / 2);
        const h = active ? 4 + v * 40 * (0.45 + edge * 0.55) : 3;
        return (
          <span
            key={i}
            className={cn('w-[3px] rounded-full transition-[height,background-color] duration-100', active ? 'bg-accent' : 'bg-line')}
            style={{ height: `${h}px`, opacity: active ? 0.45 + v * 0.55 : 1 }}
          />
        );
      })}
    </div>
  );
}

// Transcript where each new word fades in.
export function TranscriptReveal({ text, interim }: { text: string; interim: string }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <p className="text-[15px] leading-7 text-ink">
      {words.map((w, i) => (
        <motion.span
          key={`${i}-${w}`}
          initial={{ opacity: 0, y: 4, filter: 'blur(3px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.28, delay: Math.min(i * 0.012, 0.3) }}
          className="inline-block whitespace-pre"
        >
          {w + ' '}
        </motion.span>
      ))}
      {interim && <span className="text-soft">{interim}</span>}
    </p>
  );
}
