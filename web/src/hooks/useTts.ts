import { useCallback, useEffect, useState } from 'react';

// Browser text-to-speech for the "Read to patient" button.

function pickVoice(lang: 'hi' | 'en') {
  const voices = window.speechSynthesis.getVoices();
  const wanted = lang === 'hi' ? ['hi-IN', 'hi'] : ['en-IN', 'en-GB', 'en'];
  for (const w of wanted) {
    const v = voices.find((x) => x.lang.replace('_', '-').toLowerCase().startsWith(w.toLowerCase()));
    if (v) return v;
  }
  return null;
}

export function useTts() {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    if (!supported) return;
    // Voices load asynchronously in Chrome; touching the list triggers the load.
    window.speechSynthesis.getVoices();
    return () => window.speechSynthesis.cancel();
  }, [supported]);

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [supported]);

  /** Speaks the lines one by one. Returns false when no voice for the language is installed. */
  const speak = useCallback(
    (lines: string[], lang: 'hi' | 'en') => {
      if (!supported) return { ok: false, hasVoice: false };
      window.speechSynthesis.cancel();
      const voice = pickVoice(lang);
      const queue = lines.filter(Boolean);
      queue.forEach((line, i) => {
        const u = new SpeechSynthesisUtterance(line);
        u.lang = voice?.lang || (lang === 'hi' ? 'hi-IN' : 'en-IN');
        if (voice) u.voice = voice;
        u.rate = 0.88;
        if (i === 0) u.onstart = () => setSpeaking(true);
        if (i === queue.length - 1) {
          u.onend = () => setSpeaking(false);
          u.onerror = () => setSpeaking(false);
        }
        window.speechSynthesis.speak(u);
      });
      return { ok: true, hasVoice: !!voice };
    },
    [supported],
  );

  return { supported, speaking, speak, stop };
}
