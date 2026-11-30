/// <reference lib="webworker" />
// On-device speech-to-text (Whisper, running in WebAssembly) for browsers that have no
// working Web Speech API, such as Firefox. Runs in a worker so the page stays responsive.
// The model is downloaded once and then cached by the browser. No key is needed.
import { pipeline } from '@huggingface/transformers';

type Transcriber = (audio: Float32Array, options?: Record<string, unknown>) => Promise<{ text?: string } | { text?: string }[]>;

const loaded = new Map<string, Promise<Transcriber>>();

function load(model: string) {
  let p = loaded.get(model);
  if (!p) {
    p = pipeline('automatic-speech-recognition', model, {
      progress_callback: (info: { status?: string; file?: string; progress?: number }) => {
        if (info.status === 'progress' && info.file && info.file.endsWith('.onnx') && typeof info.progress === 'number') {
          self.postMessage({ type: 'progress', value: Math.round(info.progress) });
        }
      },
    }) as unknown as Promise<Transcriber>;
    loaded.set(model, p);
    p.catch(() => loaded.delete(model));
  }
  return p;
}

self.onmessage = async (event: MessageEvent<{ audio: Float32Array; lang: 'en' | 'hi' }>) => {
  const { audio, lang } = event.data;
  try {
    // English-only model for English; the multilingual model for Hindi and Hinglish.
    const model = lang === 'hi' ? 'Xenova/whisper-base' : 'Xenova/whisper-tiny.en';
    self.postMessage({ type: 'status', value: 'loading' });
    const transcriber = await load(model);
    self.postMessage({ type: 'status', value: 'transcribing' });
    const options: Record<string, unknown> = { chunk_length_s: 30, stride_length_s: 5 };
    if (lang === 'hi') Object.assign(options, { language: 'hindi', task: 'transcribe' });
    const out = await transcriber(audio, options);
    const text = Array.isArray(out) ? out.map((o) => o.text || '').join(' ') : out.text || '';
    self.postMessage({ type: 'result', text: text.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim() });
  } catch (err) {
    self.postMessage({ type: 'error', message: err instanceof Error ? err.message : String(err) });
  }
};
