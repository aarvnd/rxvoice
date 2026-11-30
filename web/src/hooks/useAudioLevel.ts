import { useEffect, useRef, useState } from 'react';

// Real microphone levels through the Web Audio API (AnalyserNode).
// `level` is a smoothed 0..1 loudness; `bars` is a small frequency snapshot for the waveform.

const BAR_COUNT = 40;

export function useAudioLevel(active: boolean) {
  const [level, setLevel] = useState(0);
  const [bars, setBars] = useState<number[]>(() => new Array(BAR_COUNT).fill(0));
  const rafRef = useRef(0);

  useEffect(() => {
    if (!active) {
      setLevel(0);
      setBars(new Array(BAR_COUNT).fill(0));
      return;
    }
    let cancelled = false;
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const Ctx = window.AudioContext || (window as any).webkitAudioContext;
        ctx = new Ctx();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.75;
        ctx.createMediaStreamSource(stream).connect(analyser);
        const freq = new Uint8Array(analyser.frequencyBinCount);
        const time = new Uint8Array(analyser.fftSize);
        let smooth = 0;
        let frame = 0;

        const tick = () => {
          if (cancelled) return;
          analyser.getByteTimeDomainData(time);
          let sum = 0;
          for (let i = 0; i < time.length; i++) {
            const v = (time[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / time.length);
          smooth = smooth * 0.8 + Math.min(1, rms * 4) * 0.2;
          frame++;
          if (frame % 2 === 0) {
            analyser.getByteFrequencyData(freq);
            const step = Math.floor((freq.length * 0.7) / BAR_COUNT) || 1;
            const next: number[] = [];
            for (let b = 0; b < BAR_COUNT; b++) {
              let m = 0;
              for (let k = 0; k < step; k++) m = Math.max(m, freq[b * step + k] || 0);
              next.push(m / 255);
            }
            setBars(next);
            setLevel(smooth);
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        // Permission errors are reported by the speech hook; the orb just stays calm.
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafRef.current);
      stream?.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => {});
    };
  }, [active]);

  return { level, bars };
}
