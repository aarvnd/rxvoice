import { useCallback, useEffect, useRef, useState } from 'react';

// Speech-to-text for dictation, in two modes:
//  - 'browser': the Web Speech API (Chrome, Edge, Safari). Live words as you speak.
//  - 'device':  record the microphone, then transcribe on this device with a Whisper model
//               (see lib/stt.worker.ts). Used where the Web Speech API is missing or fails
//               (Firefox, Brave, Opera and others). Words appear after you stop.
// No key is needed in either mode.

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
};

export type SpeechError = 'unsupported' | 'denied' | 'no-mic' | 'network' | 'device-failed' | 'other' | null;
export type SpeechMode = 'browser' | 'device';
export type SpeechPhase = 'idle' | 'loading' | 'transcribing';

function getCtor(): (new () => Recognition) | null {
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function canRecord() {
  return typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';
}

function initialMode(): SpeechMode {
  const forced = new URLSearchParams(window.location.search).get('stt');
  if (forced === 'device') return 'device';
  return getCtor() ? 'browser' : 'device';
}

/** Decodes a recording and resamples it to the 16 kHz mono signal the model expects. */
async function toMono16k(blob: Blob): Promise<Float32Array> {
  const Ctx = window.AudioContext || (window as any).webkitAudioContext;
  const ctx: AudioContext = new Ctx();
  try {
    const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
    const frames = Math.max(1, Math.ceil(decoded.duration * 16000));
    const offline = new OfflineAudioContext(1, frames, 16000);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start();
    const rendered = await offline.startRendering();
    return rendered.getChannelData(0).slice();
  } finally {
    ctx.close().catch(() => {});
  }
}

export function useSpeech(lang: string, onFinalText: (text: string) => void) {
  const [mode, setMode] = useState<SpeechMode>(initialMode);
  const supported = mode === 'browser' ? !!getCtor() : canRecord();
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [phase, setPhase] = useState<SpeechPhase>('idle');
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<SpeechError>(supported ? null : 'unsupported');
  const [switched, setSwitched] = useState(false);

  const recRef = useRef<Recognition | null>(null);
  const wantRef = useRef(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const cbRef = useRef(onFinalText);
  cbRef.current = onFinalText;
  const langRef = useRef(lang);
  langRef.current = lang;

  /* ---------- device mode ---------- */

  const getWorker = useCallback(() => {
    if (!workerRef.current) {
      const worker = new Worker(new URL('../lib/stt.worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (e: MessageEvent<{ type: string; value?: number | string; text?: string; message?: string }>) => {
        const msg = e.data;
        if (msg.type === 'progress') setProgress(msg.value as number);
        else if (msg.type === 'status') setPhase(msg.value as SpeechPhase);
        else if (msg.type === 'result') {
          setPhase('idle');
          setProgress(null);
          if (msg.text) cbRef.current(msg.text);
        } else if (msg.type === 'error') {
          console.error('[speech]', msg.message);
          setPhase('idle');
          setProgress(null);
          setError('device-failed');
        }
      };
      worker.onerror = () => {
        setPhase('idle');
        setProgress(null);
        setError('device-failed');
      };
      workerRef.current = worker;
    }
    return workerRef.current;
  }, []);

  const startDevice = useCallback(async () => {
    if (!canRecord()) {
      setError('unsupported');
      return;
    }
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        if (!chunks.length) return;
        try {
          setPhase('loading');
          const audio = await toMono16k(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }));
          getWorker().postMessage({ audio, lang: langRef.current.startsWith('hi') ? 'hi' : 'en' }, [audio.buffer]);
        } catch (err) {
          console.error('[speech]', err);
          setPhase('idle');
          setError('device-failed');
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setListening(true);
      // Start fetching the model while the doctor is still speaking.
      getWorker();
    } catch (err) {
      const name = (err as DOMException)?.name;
      setError(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : name === 'NotFoundError' ? 'no-mic' : 'other');
    }
  }, [getWorker]);

  const stopDevice = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    recorderRef.current = null;
    setListening(false);
  }, []);

  /* ---------- browser mode ---------- */

  const startBrowser = useCallback(() => {
    const Ctor = getCtor();
    if (!Ctor) {
      setMode('device');
      return;
    }
    setError(null);
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e: any) => {
      let live = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) cbRef.current(r[0].transcript.trim());
        else live += r[0].transcript;
      }
      setInterim(live);
    };
    rec.onerror = (e: any) => {
      const code = e?.error;
      if (code === 'no-speech' || code === 'aborted') return;
      wantRef.current = false;
      if (code === 'not-allowed') setError('denied');
      else if (code === 'audio-capture') setError('no-mic');
      else if ((code === 'network' || code === 'service-not-allowed' || code === 'language-not-supported') && canRecord()) {
        // The browser exposes the API but its speech service does not work here
        // (Brave, Opera, offline). Switch to on-device recognition.
        setMode('device');
        setSwitched(true);
        setError(null);
      } else if (code === 'network') setError('network');
      else setError('other');
    };
    rec.onend = () => {
      // Chrome ends recognition after a pause; restart while the doctor is still dictating.
      if (wantRef.current) {
        try {
          rec.start();
          return;
        } catch {
          /* fall through */
        }
      }
      setListening(false);
      setInterim('');
    };
    recRef.current = rec;
    wantRef.current = true;
    try {
      rec.start();
      setListening(true);
    } catch {
      setError('other');
    }
  }, [lang]);

  const stopBrowser = useCallback(() => {
    wantRef.current = false;
    recRef.current?.stop();
    setListening(false);
    setInterim('');
  }, []);

  /* ---------- public API ---------- */

  const start = useCallback(() => {
    if (phase !== 'idle') return;
    if (mode === 'browser') startBrowser();
    else void startDevice();
  }, [mode, phase, startBrowser, startDevice]);

  const stop = useCallback(() => {
    stopBrowser();
    stopDevice();
  }, [stopBrowser, stopDevice]);

  useEffect(
    () => () => {
      wantRef.current = false;
      recRef.current?.abort();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      workerRef.current?.terminate();
    },
    [],
  );

  return {
    supported,
    mode,
    switched,
    listening,
    interim,
    phase,
    progress,
    busy: phase !== 'idle',
    error,
    start,
    stop,
  };
}
