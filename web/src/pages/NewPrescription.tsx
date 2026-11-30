import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { AlertTriangle, Check, CircleSlash, Copy, FileText, Keyboard, MicOff, Printer, RotateCcw, Send, Share2, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { api, emptyPrescription, prescriptionToText, SAMPLE_EN, SAMPLE_HI, type Health, type Prescription, type Settings, type Warning } from '@/lib/api';
import { useSpeech } from '@/hooks/useSpeech';
import { useAudioLevel } from '@/hooks/useAudioLevel';
import { useTts } from '@/hooks/useTts';
import { MicOrb, TranscriptReveal, Waveform } from '@/components/MicOrb';
import { RxCard } from '@/components/RxCard';
import { Button } from '@/components/ui/button';
import { Badge, Card, Kbd, Textarea } from '@/components/ui/primitives';
import { Dialog, DialogContent, Tabs, TabsList, TabsTrigger, Tip } from '@/components/ui/overlays';
import { FlowStepper, HeardChecklist, ListeningPill, Spotlight } from '@/components/Guides';
import { DoseSchedule, MedicineIcon } from '@/components/Medical';
import { HowItWorks } from '@/components/Illustrations';
import { InfoTip } from '@/components/InfoTip';
import { cn } from '@/lib/utils';

export interface Draft {
  transcript: string;
  rx: Prescription;
  warnings: Warning[];
  saved: Prescription | null;
}

export const emptyDraft = (): Draft => ({ transcript: '', rx: emptyPrescription(), warnings: [], saved: null });

/** "last prescription for Ramesh" / "Ramesh ko pichhli baar kya diya tha" -> patient name ('' = just open history). */
function historyCommand(text: string): string | null {
  const t = text.trim().replace(/[.?!।]+$/g, '');
  let m = t.match(/^(?:show |open )?(?:the )?last (?:prescription|visit)(?: (?:for|of) (.+))?$/i);
  if (m) return (m[1] || '').trim();
  m = t.match(/^(?:(.+?) (?:ko|ka|ki|ke liye) )?pich+h?a?li ba+r(?: kya di?ya tha)?$/i);
  if (m) return (m[1] || '').trim();
  return null;
}

export function NewPrescription({
  draft,
  setDraft,
  health,
  settings,
  onPrint,
  onLastVisit,
  onSaved,
}: {
  draft: Draft;
  setDraft: (updater: (d: Draft) => Draft) => void;
  health: Health | null;
  settings: Settings | null;
  onPrint: (rx: Prescription) => void;
  onLastVisit: (name: string) => void;
  onSaved: () => void;
}) {
  const [lang, setLang] = useState<'en' | 'hi'>('en');
  const [parsing, setParsing] = useState(false);
  const [typing, setTyping] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [spoken, setSpoken] = useState<string[] | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const shareAreaRef = useRef<HTMLTextAreaElement>(null);
  const parseSeq = useRef(0);
  const tts = useTts();

  const { transcript, rx, warnings, saved } = draft;

  const appendFinal = useCallback(
    (text: string) => {
      if (!text) return;
      const cmd = historyCommand(text);
      if (cmd !== null) {
        onLastVisit(cmd);
        return;
      }
      setDraft((d) => ({ ...d, transcript: (d.transcript ? d.transcript + ' ' : '') + text, saved: null }));
    },
    [onLastVisit, setDraft],
  );

  const speech = useSpeech(lang === 'hi' ? 'hi-IN' : 'en-IN', appendFinal);
  const audio = useAudioLevel(speech.listening);

  // Parse the dictation on the server shortly after it changes.
  const lastParsed = useRef('');
  useEffect(() => {
    const text = transcript.trim();
    if (text === lastParsed.current) return;
    if (!text) {
      lastParsed.current = '';
      return;
    }
    const seq = ++parseSeq.current;
    const timer = setTimeout(async () => {
      setParsing(true);
      try {
        const res = await api.parse(text, lang);
        if (seq !== parseSeq.current) return;
        lastParsed.current = text;
        setDraft((d) => ({ ...d, rx: { ...res.prescription, lang, transcript: text }, warnings: res.warnings || [] }));
      } catch (e) {
        if (seq === parseSeq.current) toast.error((e as Error).message);
      } finally {
        if (seq === parseSeq.current) setParsing(false);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [transcript, lang, setDraft]);

  const toggleMic = useCallback(() => {
    if (speech.listening) speech.stop();
    else speech.start();
  }, [speech]);

  // Space starts/stops dictation when no field is focused.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) return;
      const el = document.activeElement as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'SELECT' || el?.isContentEditable) return;
      if (document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      toggleMic();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleMic]);

  const useSample = () => {
    speech.stop();
    const sample = lang === 'hi' ? SAMPLE_HI : SAMPLE_EN;
    setDraft((d) => ({ ...d, transcript: sample, saved: null }));
    toast.success('Sample dictation loaded');
  };

  const reset = () => {
    speech.stop();
    tts.stop();
    lastParsed.current = '';
    parseSeq.current++;
    setSpoken(null);
    setDraft(() => emptyDraft());
  };

  const unclear = rx.medicines.filter((m) => m.unclear).length;
  const hasContent = rx.medicines.length > 0 || !!rx.patient.name;
  const blockers: string[] = [];
  if (!rx.patient.name.trim()) blockers.push('Add the patient name.');
  if (rx.medicines.filter((m) => m.name.trim()).length === 0) blockers.push('Add at least one medicine.');
  if (unclear > 0) blockers.push(`Check ${unclear} unclear ${unclear === 1 ? 'medicine' : 'medicines'}: correct the name or mark it as checked.`);

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.save({
        ...rx,
        medicines: rx.medicines.filter((m) => m.name.trim()),
        lang,
        transcript,
        doctor: settings?.doctorName,
        clinic: settings?.clinicName,
      });
      setDraft((d) => ({ ...d, saved: res, rx: res }));
      setConfirmOpen(false);
      setChecked(false);
      toast.success(`Saved for ${res.patient.name}`, { description: 'The prescription is now in history.' });
      onSaved();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const readAloud = async () => {
    if (tts.speaking) {
      tts.stop();
      return;
    }
    if (!tts.supported) {
      toast.error('This browser cannot read aloud. Use Chrome or Edge.');
      return;
    }
    try {
      const res = await api.instructions(rx, 'hi');
      setSpoken(res.lines?.length ? res.lines : [res.text]);
      const out = tts.speak(res.lines?.length ? res.lines : [res.text], 'hi');
      if (!out.hasVoice) toast.message('No Hindi voice found on this device', { description: 'Using the default voice. The Hindi text is shown on screen.' });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const shareText = prescriptionToText(rx, settings);
  const canSystemShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  // Copy works everywhere: the async Clipboard API first, then the older selection-based copy.
  const copyShareText = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareText);
      } else {
        throw new Error('clipboard api unavailable');
      }
      toast.success('Prescription copied as text');
    } catch {
      const area = shareAreaRef.current;
      let ok = false;
      if (area) {
        area.focus();
        area.select();
        area.setSelectionRange(0, area.value.length);
        try {
          ok = document.execCommand('copy');
        } catch {
          ok = false;
        }
      }
      if (ok) toast.success('Prescription copied as text');
      else toast.message('Text is selected', { description: 'Press Ctrl+C (or long-press and Copy) to copy it.' });
    }
  };

  const systemShare = async () => {
    try {
      await navigator.share({ title: `Prescription for ${rx.patient.name || 'patient'}`, text: shareText });
    } catch (e) {
      if ((e as DOMException)?.name !== 'AbortError') toast.error('Sharing was blocked. Use Copy or WhatsApp instead.');
    }
  };

  useEffect(() => {
    if (speech.switched) toast.message('Using on-device voice recognition', { description: 'This browser has no working speech service. Words appear after you stop.' });
  }, [speech.switched]);

  const micTitle = speech.listening
    ? speech.mode === 'device'
      ? 'Recording. Tap to stop and transcribe.'
      : 'Listening. Tap to stop.'
    : speech.phase === 'loading'
      ? speech.progress !== null && speech.progress < 100
        ? `Getting the speech model ${speech.progress}%`
        : 'Preparing speech model'
      : speech.phase === 'transcribing'
        ? 'Writing what you said'
        : 'Tap and speak prescription';

  const speechMessage =
    speech.error === 'unsupported'
      ? 'This browser cannot use the microphone here. Type or paste the dictation below, or open RxVoice in Chrome, Edge, Safari or Firefox.'
      : speech.error === 'device-failed'
        ? 'On-device voice recognition could not start. Check the internet connection for the one-time model download, or type the dictation below.'
      : speech.error === 'denied'
        ? 'Microphone permission was denied. Allow the microphone in the address bar, or type the dictation below.'
        : speech.error === 'no-mic'
          ? 'No microphone was found. Connect one, or type the dictation below.'
          : speech.error === 'network'
            ? 'Voice recognition needs an internet connection in this browser. You can type the dictation below.'
            : speech.error === 'other'
              ? 'Voice input stopped unexpectedly. Try again, or type the dictation below.'
              : null;

  return (
    <div className="pb-28">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            New prescription
            <InfoTip label="How this screen works">
              Speak while you examine the patient. Review the prescription, confirm it, then print it or read it to the patient in Hindi.
            </InfoTip>
          </h1>
          <div className="mt-4">
            <FlowStepper step={saved ? 3 : confirmOpen ? 2 : hasContent ? 1 : 0} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {health && !health.aiKeySet && (
            <Tip label="Optional. Set ANTHROPIC_API_KEY to add AI parsing. Everything works without it.">
              <span>
                <Badge variant="outline">
                  <CircleSlash /> AI key not set, using built-in parser
                </Badge>
              </span>
            </Tip>
          )}
          {health?.aiKeySet && (
            <Badge variant="accent">
              <Sparkles /> AI parsing on
            </Badge>
          )}
          {hasContent && (
            <Button size="sm" variant="ghost" onClick={reset}>
              <RotateCcw /> Start over
            </Button>
          )}
        </div>
      </div>

      {!hasContent && <HowItWorks />}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        {/* Left: dictation */}
        <Card className="min-w-0 overflow-hidden">
         <Spotlight className="flex flex-col items-center p-6">
          <div className="dot-grid -mx-6 -mt-6 flex w-[calc(100%+3rem)] flex-col items-center px-6 pt-6">
          <div className="flex w-full items-center justify-between">
            <ListeningPill listening={speech.listening} />
          <Tabs value={lang} onValueChange={(v) => { speech.stop(); setLang(v as 'en' | 'hi'); }}>
            <TabsList aria-label="Dictation language">
              <TabsTrigger value="en">English</TabsTrigger>
              <TabsTrigger value="hi" className="font-hindi">हिन्दी</TabsTrigger>
            </TabsList>
          </Tabs>
          </div>

          <MicOrb listening={speech.listening} level={audio.level} disabled={!speech.supported || speech.busy} onToggle={toggleMic} />

          <p className="text-lg font-semibold tracking-tight" aria-live="polite">
            {micTitle}
          </p>
          {speech.mode === 'device' && speech.supported && (
            <p className="mt-1 text-center text-xs text-soft">On-device recognition: words appear after you stop.</p>
          )}
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-soft">
            <Keyboard className="size-3.5" /> Press <Kbd>Space</Kbd> to start or stop
          </p>

          <div className="mt-5 w-full pb-5">
            <Waveform bars={audio.bars} active={speech.listening} />
          </div>
          </div>


          <AnimatePresence>
            {speechMessage && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                role="alert"
                className="mt-4 flex w-full items-start gap-2 rounded-lg bg-warn-soft px-3 py-2.5 text-[13px] text-warn"
              >
                <MicOff className="mt-0.5 size-4 shrink-0" /> {speechMessage}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="w-full border-t border-line pt-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="label flex items-center gap-1.5">
                Live transcript
                <InfoTip label="What to say">
                  Say the patient, the complaint, then each medicine with dose, frequency and days. To open an earlier visit, say
                  "last prescription for Ramesh" or "Ramesh ko pichhli baar kya diya tha".
                </InfoTip>
              </span>
              <button
                type="button"
                onClick={() => setTyping((v) => !v)}
                className="text-xs font-medium text-accent hover:underline"
              >
                {typing ? 'Done typing' : 'Type or paste instead'}
              </button>
            </div>
            {typing ? (
              <Textarea
                rows={6}
                autoFocus
                value={transcript}
                onChange={(e) => setDraft((d) => ({ ...d, transcript: e.target.value, saved: null }))}
                placeholder="Patient Ramesh Kumar, age 45, fever. Paracetamol 650 one tablet three times a day after food for 5 days."
              />
            ) : (
              <div
                className={cn(
                  'scroll-thin min-h-[132px] max-h-56 w-full overflow-y-auto rounded-lg border border-line bg-bg/60 px-4 py-3',
                  lang === 'hi' && 'font-hindi',
                )}
                aria-live="polite"
              >
                {transcript || speech.interim ? (
                  <TranscriptReveal text={transcript} interim={speech.interim} />
                ) : (
                  <p className="text-sm leading-6 text-soft">Your words appear here.</p>
                )}
              </div>
            )}
          </div>

          <div className="mt-4 flex w-full flex-wrap items-center gap-2">
            <Button variant="subtle" size="sm" onClick={useSample}>
              <FileText /> Use sample dictation
            </Button>
            <span className="text-xs text-soft">No microphone needed.</span>
          </div>
          <div className="w-full mt-4 border-t border-line pt-4">
            <span className="label mb-2 block">Heard so far</span>
            <HeardChecklist rx={rx} />
          </div>
         </Spotlight>
        </Card>

        {/* Right: prescription */}
        <div className="min-w-0 space-y-4">
          <RxCard
            rx={rx}
            warnings={warnings}
            parsing={parsing}
            active={speech.listening || parsing}
            onChange={(next) => setDraft((d) => ({ ...d, rx: next, saved: null }))}
          />
          <AnimatePresence>
            {spoken && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <Card className="p-5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="label">Read to patient</span>
                    {tts.speaking && <Badge variant="accent">Speaking</Badge>}
                  </div>
                  <div className="space-y-1.5 font-hindi text-[15px] leading-7">
                    {spoken.map((l, i) => (
                      <p key={i}>{l}</p>
                    ))}
                  </div>
                  <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
                    {rx.medicines.filter((m) => m.name.trim()).map((m, i) => (
                      <div key={i} className="rounded-lg border border-line bg-bg/60 p-3">
                        <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
                          <span className="text-accent"><MedicineIcon dose={m.dose} className="size-5" /></span>
                          {m.name} <span className="font-mono text-xs font-normal text-soft">{m.duration}</span>
                        </p>
                        <DoseSchedule frequency={m.frequency} timing={m.timing} size="lg" hindi />
                      </div>
                    ))}
                  </div>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Sticky action bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:left-[var(--sidebar-w)]">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-2 px-4 py-3 sm:px-8">
          <div className="mr-auto hidden items-center gap-2 text-[13px] text-soft md:flex">
            {saved ? (
              <>
                <Check className="size-4 text-accent" /> Confirmed and saved
              </>
            ) : unclear > 0 ? (
              <>
                <AlertTriangle className="size-4 text-warn" /> {unclear} unclear, check before saving
              </>
            ) : (
'Doctor confirms before saving.'
            )}
          </div>
          <Button variant="outline" onClick={() => setShareOpen(true)} disabled={!hasContent}>
            <Copy /> <span className="hidden sm:inline">Share</span>
          </Button>
          <Button variant="outline" onClick={readAloud} disabled={rx.medicines.length === 0}>
            {tts.speaking ? <VolumeX /> : <Volume2 />}
            <span className="hidden sm:inline">{tts.speaking ? 'Stop reading' : 'Read to patient (Hindi)'}</span>
            <span className="sm:hidden">{tts.speaking ? 'Stop' : 'Read'}</span>
          </Button>
          <Button variant="outline" onClick={() => onPrint(rx)} disabled={rx.medicines.length === 0}>
            <Printer /> Print
          </Button>
          {saved ? (
            <Button variant="primary" onClick={reset}>
              <RotateCcw /> Next patient
            </Button>
          ) : (
            <Button variant="primary" className={cn(hasContent && 'shine')} onClick={() => setConfirmOpen(true)} disabled={!hasContent}>
              <Check /> Confirm &amp; Save
            </Button>
          )}
        </div>
      </div>

      {/* Share: copy, WhatsApp or the device share sheet. The text box is the fallback that always works. */}
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent title="Share prescription" description="Copy the text, send it on WhatsApp, or use your device's share menu.">
          <div className="space-y-4 p-5">
            <textarea
              ref={shareAreaRef}
              readOnly
              rows={9}
              value={shareText}
              aria-label="Prescription text"
              onFocus={(e) => e.currentTarget.select()}
              className="scroll-thin w-full resize-none rounded-lg border border-line bg-bg/60 px-3 py-2.5 font-mono text-[13px] leading-relaxed text-ink outline-none focus:border-accent"
            />
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={copyShareText}>
                <Copy /> Copy text
              </Button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-medium text-ink transition-colors hover:bg-muted"
              >
                <Send className="size-4" /> WhatsApp
              </a>
              {canSystemShare && (
                <Button variant="primary" onClick={systemShare}>
                  <Share2 /> Share
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Doctor confirmation */}
      <Dialog open={confirmOpen} onOpenChange={(v) => { setConfirmOpen(v); if (!v) setChecked(false); }}>
        <DialogContent title="Confirm prescription" description="Read it once. Nothing is saved until you confirm.">
          <div className="space-y-4 p-5">
            <div className="rounded-lg border border-line bg-bg/60 p-4">
              <p className="text-sm font-semibold">
                {rx.patient.name || 'Patient name missing'}
                <span className="font-normal text-soft">
                  {rx.patient.age ? `, ${rx.patient.age} yrs` : ''}
                  {rx.patient.gender ? `, ${rx.patient.gender === 'M' ? 'Male' : 'Female'}` : ''}
                </span>
              </p>
              {rx.complaints && <p className="mt-0.5 text-[13px] text-soft">{rx.complaints}</p>}
              <ol className="mt-3 space-y-2">
                {rx.medicines.map((m, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span className="font-mono text-xs text-soft">{i + 1}.</span>
                    <span>
                      <span className="font-medium">{m.name || 'Unnamed'}</span>{' '}
                      <span className="font-mono text-[13px] text-soft">
                        {[m.strength, m.dose, m.frequency, m.timing, m.duration].filter(Boolean).join(' · ')}
                      </span>
                      {m.unclear && (
                        <Badge variant="warn" className="ml-2">
                          Please check
                        </Badge>
                      )}
                    </span>
                  </li>
                ))}
              </ol>
              {rx.followUp && <p className="mt-3 text-[13px] text-soft">Follow-up: {rx.followUp}</p>}
            </div>

            {warnings.length > 0 && (
              <ul className="space-y-1.5">
                {warnings.map((w, i) => (
                  <li key={i} className={cn('rounded-lg px-3 py-2 text-[13px]', w.level === 'danger' ? 'bg-danger-soft text-danger' : 'bg-warn-soft text-warn')}>
                    {w.message}
                  </li>
                ))}
              </ul>
            )}

            {blockers.length > 0 ? (
              <ul className="space-y-1 rounded-lg bg-warn-soft px-3 py-2.5 text-[13px] text-warn">
                {blockers.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            ) : (
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 accent-[rgb(var(--accent))]"
                  checked={checked}
                  onChange={(e) => setChecked(e.target.checked)}
                />
                <span>I have checked every medicine, dose and duration, and I confirm this prescription.</span>
              </label>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmOpen(false)}>
                Keep editing
              </Button>
              <Button variant="primary" disabled={blockers.length > 0 || !checked || saving} onClick={save}>
                <Check /> {saving ? 'Saving' : 'Confirm & Save'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
