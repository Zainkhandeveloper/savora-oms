'use client';

import { useCallback, useEffect, useId, useState, useSyncExternalStore } from 'react';
import {
  Accessibility,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  Eye,
  Type,
  Ear,
  Keyboard,
  Sparkles,
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useA11y } from '@/components/providers/A11yProvider';
import { useTheme } from '@/components/providers/ThemeProvider';
import type { A11yPrefs, ColorVision, Simulation, TextScale } from '@/lib/a11y-prefs';
import { playSound, speak, speechSupported, stopSpeaking } from '@/lib/sound';
import { cn } from '@/lib/utils';
import { ReadingGuide } from '@/components/a11y/ReadingGuide';
import { VOICE_HELP, useVoiceCommands, voiceSupported } from '@/components/a11y/use-voice-commands';

const TEXT_STEPS: TextScale[] = ['100', '115', '130'];

const noopSubscribe = () => () => {};

/** Text of the main content, for "Read this page". Uses the selection if there is one. */
function pageText() {
  const selection = window.getSelection()?.toString().trim();
  if (selection) return selection;
  const main = document.getElementById('main-content') ?? document.body;
  return main.innerText;
}

export function AccessibilityPanel() {
  const [open, setOpen] = useState(false);
  const { prefs, setPref, reset } = useA11y();
  const { setTheme } = useTheme();
  const [rate, setRate] = useState(1);
  const [reading, setReading] = useState<'idle' | 'playing' | 'paused'>('idle');
  const canSpeak = useSyncExternalStore(noopSubscribe, speechSupported, () => false);
  const canListen = useSyncExternalStore(noopSubscribe, voiceSupported, () => false);

  const readPage = useCallback(() => {
    speak(pageText(), { rate });
    setReading('playing');
  }, [rate]);

  const changeText = useCallback(
    (direction: 1 | -1) => {
      const i = TEXT_STEPS.indexOf(prefs.textScale);
      const next = TEXT_STEPS[Math.min(TEXT_STEPS.length - 1, Math.max(0, i + direction))];
      setPref('textScale', next);
    },
    [prefs.textScale, setPref],
  );

  const voice = useVoiceCommands({
    setDark: (dark) => setTheme(dark ? 'dark' : 'light'),
    changeText,
    readPage,
  });

  // Track the speech engine so the play / pause buttons show the real state.
  useEffect(() => {
    if (reading === 'idle' || !canSpeak) return;
    const timer = window.setInterval(() => {
      if (!window.speechSynthesis.speaking) setReading('idle');
    }, 500);
    return () => window.clearInterval(timer);
  }, [reading, canSpeak]);

  // HCI (flexibility / accelerators): keyboard shortcuts for every audio + a11y feature.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement | null)?.closest('input, textarea, select, [contenteditable="true"]');
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const key = e.key.toLowerCase();
        if (key === 'a') {
          e.preventDefault();
          setOpen((o) => !o);
        } else if (key === 'v' && canListen) {
          e.preventDefault();
          if (voice.listening) voice.stop();
          else voice.start();
        } else if (key === 'r' && canSpeak) {
          e.preventDefault();
          if (window.speechSynthesis.speaking) {
            stopSpeaking();
            setReading('idle');
          } else readPage();
        }
        return;
      }
      if (typing) return;
      if (e.key === '?') {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === '/') {
        const search = document.getElementById('menu-search');
        if (search) {
          e.preventDefault();
          search.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canListen, canSpeak, readPage, voice]);

  const toggle = <K extends keyof A11yPrefs>(key: K) => (checked: boolean) => {
    setPref(key, checked as A11yPrefs[K]);
    playSound('toggle');
  };

  const activeCount = [
    prefs.colorVision !== 'default',
    prefs.simulate !== 'none',
    prefs.highContrast,
    prefs.textScale !== '100',
    prefs.readableSpacing,
    prefs.underlineLinks,
    prefs.bigCursor,
    prefs.readingGuide,
    prefs.reduceMotion,
    prefs.soundEffects,
    prefs.speakAlerts,
  ].filter(Boolean).length;

  return (
    <>
      {/* Floating launcher: always in the same place (HCI: consistency, discoverability). */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Accessibility options${activeCount ? `, ${activeCount} on` : ''} (Alt+A)`}
        title="Accessibility options (Alt+A)"
        className="a11y-fab group fixed bottom-5 left-5 z-[60] flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-xl shadow-violet-600/30 transition-transform hover:scale-110 focus-visible:scale-110"
      >
        <span className="absolute inset-0 rounded-full bg-violet-500/40 motion-safe:animate-ping [animation-duration:3s]" aria-hidden="true" />
        <Accessibility className="relative h-7 w-7 transition-transform duration-500 group-hover:rotate-[360deg]" aria-hidden="true" />
        {activeCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-amber-400 px-1 text-xs font-bold text-amber-950 ring-2 ring-background" aria-hidden="true">
            {activeCount}
          </span>
        )}
      </button>

      {/* Voice listening indicator */}
      {voice.listening && (
        <div
          role="status"
          className="fixed bottom-24 left-5 z-[60] flex max-w-xs items-center gap-3 rounded-2xl border bg-popover px-4 py-3 text-popover-foreground shadow-2xl animate-in fade-in slide-in-from-bottom-2"
        >
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-red-600" />
          </span>
          <div>
            <p className="text-sm font-semibold">Listening…</p>
            <p className="text-sm text-muted-foreground">{voice.transcript || 'Say a command, e.g. “open menu”'}</p>
          </div>
        </div>
      )}

      {prefs.readingGuide && <ReadingGuide />}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="left-auto right-0 top-0 h-dvh max-h-dvh w-full max-w-md translate-x-0 translate-y-0 overflow-y-auto rounded-none rounded-l-2xl p-0 sm:max-w-md data-open:slide-in-from-right data-closed:slide-out-to-right">
          <DialogHeader className="sticky top-0 z-10 border-b bg-popover/95 px-6 py-5 backdrop-blur">
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Accessibility className="h-6 w-6 text-violet-700 dark:text-violet-300" aria-hidden="true" />
              Accessibility
            </DialogTitle>
            <DialogDescription>
              Make the site easier to see, hear and use. Your choices are saved on this device.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-8 px-6 pb-8 pt-2">
            <Section icon={Eye} title="Colour & vision">
              <Choice<ColorVision>
                label="Colour-blind friendly colours"
                hint="Replaces colours that are hard to tell apart. Status is always shown by icons and words too."
                value={prefs.colorVision}
                onChange={(v) => setPref('colorVision', v)}
                options={[
                  { value: 'default', label: 'Standard' },
                  { value: 'red-green', label: 'Red–green' },
                  { value: 'blue-yellow', label: 'Blue–yellow' },
                  { value: 'mono', label: 'Monochrome' },
                ]}
              />
              <SelectRow
                label="Preview as colour blind (for testing)"
                value={prefs.simulate}
                onChange={(v) => setPref('simulate', v as Simulation)}
                options={[
                  { value: 'none', label: 'Off' },
                  { value: 'protanopia', label: 'Protanopia (no red)' },
                  { value: 'deuteranopia', label: 'Deuteranopia (no green)' },
                  { value: 'tritanopia', label: 'Tritanopia (no blue)' },
                  { value: 'achromatopsia', label: 'Achromatopsia (no colour)' },
                ]}
              />
              <Toggle label="High contrast" hint="Darker text and stronger borders." checked={prefs.highContrast} onChange={toggle('highContrast')} />
              <Toggle label="Big cursor" checked={prefs.bigCursor} onChange={toggle('bigCursor')} />
            </Section>

            <Section icon={Type} title="Text & reading">
              <Choice<TextScale>
                label="Text size"
                value={prefs.textScale}
                onChange={(v) => setPref('textScale', v)}
                options={[
                  { value: '100', label: 'A', className: 'text-sm' },
                  { value: '115', label: 'A', className: 'text-base' },
                  { value: '130', label: 'A', className: 'text-lg' },
                ]}
                ariaLabels={['Normal text', 'Large text', 'Extra large text']}
              />
              <Toggle label="Readable spacing" hint="More space between letters, words and lines (helps dyslexia)." checked={prefs.readableSpacing} onChange={toggle('readableSpacing')} />
              <Toggle label="Underline all links" checked={prefs.underlineLinks} onChange={toggle('underlineLinks')} />
              <Toggle label="Reading guide" hint="A bright band follows your pointer to keep your place." checked={prefs.readingGuide} onChange={toggle('readingGuide')} />
            </Section>

            <Section icon={Sparkles} title="Motion">
              <Toggle label="Reduce motion" hint="Turns off scrolling effects, sparkles and moving backgrounds." checked={prefs.reduceMotion} onChange={toggle('reduceMotion')} />
            </Section>

            <Section icon={Ear} title="Sound & speech">
              <Toggle
                label="Sound effects"
                hint="Soft sounds for clicks, success and errors."
                checked={prefs.soundEffects}
                onChange={(checked) => {
                  setPref('soundEffects', checked);
                  if (checked) playSound('success', true);
                }}
              />
              {canSpeak && (
                <>
                  <Toggle label="Read notifications aloud" checked={prefs.speakAlerts} onChange={toggle('speakAlerts')} />
                  <div className="rounded-xl border bg-muted/40 p-4">
                    <p className="font-medium">Read this page aloud</p>
                    <p className="mb-3 text-sm text-muted-foreground">Select text first to read only that part. Shortcut: Alt+R.</p>
                    <div className="flex flex-wrap items-center gap-2">
                      {reading === 'playing' ? (
                        <Button
                          variant="outline"
                          onClick={() => {
                            window.speechSynthesis.pause();
                            setReading('paused');
                          }}
                        >
                          <Pause aria-hidden="true" /> Pause
                        </Button>
                      ) : reading === 'paused' ? (
                        <Button
                          variant="outline"
                          onClick={() => {
                            window.speechSynthesis.resume();
                            setReading('playing');
                          }}
                        >
                          <Play aria-hidden="true" /> Resume
                        </Button>
                      ) : (
                        <Button
                          onClick={() => {
                            setOpen(false);
                            readPage();
                          }}
                          className="bg-gradient-to-r from-violet-600 to-indigo-600"
                        >
                          <Volume2 aria-hidden="true" /> Read page
                        </Button>
                      )}
                      {reading !== 'idle' && (
                        <Button
                          variant="ghost"
                          onClick={() => {
                            stopSpeaking();
                            setReading('idle');
                          }}
                        >
                          <Square aria-hidden="true" /> Stop
                        </Button>
                      )}
                      <label className="ml-auto flex items-center gap-2 text-sm">
                        Speed
                        <select
                          value={rate}
                          onChange={(e) => setRate(Number(e.target.value))}
                          className="h-9 rounded-lg border border-input bg-background px-2"
                        >
                          <option value={0.75}>Slow</option>
                          <option value={1}>Normal</option>
                          <option value={1.3}>Fast</option>
                        </select>
                      </label>
                    </div>
                  </div>
                </>
              )}
              {canListen && (
                <div className="rounded-xl border bg-muted/40 p-4">
                  <p className="font-medium">Voice commands</p>
                  <p className="mb-3 text-sm text-muted-foreground">Control the site by speaking. Shortcut: Alt+V.</p>
                  <Button
                    variant={voice.listening ? 'destructive' : 'outline'}
                    onClick={() => {
                      if (voice.listening) voice.stop();
                      else {
                        setOpen(false);
                        voice.start();
                      }
                    }}
                  >
                    {voice.listening ? <MicOff aria-hidden="true" /> : <Mic aria-hidden="true" />}
                    {voice.listening ? 'Stop listening' : 'Start listening'}
                  </Button>
                  <details className="mt-3 text-sm">
                    <summary className="font-medium">What can I say?</summary>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
                      {VOICE_HELP.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  </details>
                </div>
              )}
            </Section>

            <Section icon={Keyboard} title="Keyboard shortcuts">
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                {[
                  ['Alt + A', 'Open or close this panel'],
                  ['?', 'Open this panel'],
                  ['/', 'Search the menu (on the menu page)'],
                  ['Alt + R', 'Read the page aloud / stop'],
                  ['Alt + V', 'Voice commands'],
                  ['Tab', 'Move between links and buttons'],
                  ['Esc', 'Close dialogs and menus'],
                ].map(([key, what]) => (
                  <div key={key} className="contents">
                    <dt>
                      <kbd className="rounded-md border bg-muted px-2 py-0.5 font-mono text-xs font-semibold">{key}</kbd>
                    </dt>
                    <dd className="text-muted-foreground">{what}</dd>
                  </div>
                ))}
              </dl>
            </Section>

            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                reset();
                playSound('whoosh', true);
              }}
            >
              <RotateCcw aria-hidden="true" /> Reset all accessibility settings
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Section({ icon: Icon, title, children }: { icon: typeof Eye; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        <Icon className="h-4 w-4" aria-hidden="true" />
        {title}
      </h3>
      {children}
    </section>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="text-sm text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} aria-describedby={hint ? `${id}-hint` : undefined} className="mt-0.5" />
    </div>
  );
}

function Choice<T extends string>({
  label,
  hint,
  value,
  onChange,
  options,
  ariaLabels,
}: {
  label: string;
  hint?: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; className?: string }[];
  ariaLabels?: string[];
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="font-medium">{label}</legend>
      {hint && <p className="mb-2 text-sm text-muted-foreground">{hint}</p>}
      <div className="mt-2 grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-muted p-1">
        {options.map((o, i) => (
          <label
            key={o.value}
            className={cn(
              'flex min-h-11 items-center justify-center rounded-lg px-2 text-center text-sm font-medium transition-all has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ring',
              value === o.value ? 'bg-background shadow-sm ring-1 ring-violet-600/40' : 'text-muted-foreground hover:text-foreground',
              o.className,
            )}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => {
                onChange(o.value);
                playSound('toggle');
              }}
              className="sr-only"
              aria-label={ariaLabels?.[i]}
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function SelectRow({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full rounded-lg border border-input bg-background px-3"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
