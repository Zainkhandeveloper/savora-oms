/**
 * HCI (multimodal feedback): short synthesised sounds confirm actions for users who
 * benefit from audio cues. Off by default (users opt in from the Accessibility panel),
 * never the ONLY feedback (every sound has a visual counterpart), and generated with the
 * Web Audio API so there are no audio files to download.
 */

export type SoundName = 'click' | 'pop' | 'success' | 'error' | 'whoosh' | 'toggle' | 'notify';

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function soundEnabled() {
  return typeof document !== 'undefined' && document.documentElement.dataset.sound === 'on';
}

function tone(
  ac: AudioContext,
  { freq, to, start = 0, duration = 0.12, type = 'sine', volume = 0.12 }: {
    freq: number;
    to?: number;
    start?: number;
    duration?: number;
    type?: OscillatorType;
    volume?: number;
  },
) {
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + duration);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

/** Play a UI sound. `force` plays it even when sound effects are off (used for the preview). */
export function playSound(name: SoundName, force = false) {
  if (!force && !soundEnabled()) return;
  const ac = audio();
  if (!ac) return;
  switch (name) {
    case 'click':
      tone(ac, { freq: 1800, to: 1200, duration: 0.04, type: 'triangle', volume: 0.05 });
      break;
    case 'pop':
      tone(ac, { freq: 420, to: 880, duration: 0.11, type: 'sine', volume: 0.14 });
      break;
    case 'toggle':
      tone(ac, { freq: 660, duration: 0.06, type: 'square', volume: 0.04 });
      tone(ac, { freq: 990, start: 0.06, duration: 0.06, type: 'square', volume: 0.04 });
      break;
    case 'success':
      [523.25, 659.25, 783.99].forEach((f, i) =>
        tone(ac, { freq: f, start: i * 0.09, duration: 0.22, type: 'sine', volume: 0.11 }),
      );
      break;
    case 'error':
      tone(ac, { freq: 220, to: 140, duration: 0.22, type: 'sawtooth', volume: 0.06 });
      tone(ac, { freq: 180, to: 110, start: 0.12, duration: 0.22, type: 'sawtooth', volume: 0.05 });
      break;
    case 'notify':
      tone(ac, { freq: 880, duration: 0.12, volume: 0.1 });
      tone(ac, { freq: 1320, start: 0.13, duration: 0.18, volume: 0.1 });
      break;
    case 'whoosh': {
      const t0 = ac.currentTime;
      const buffer = ac.createBuffer(1, ac.sampleRate * 0.35, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const src = ac.createBufferSource();
      const filter = ac.createBiquadFilter();
      const gain = ac.createGain();
      src.buffer = buffer;
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(400, t0);
      filter.frequency.exponentialRampToValueAtTime(2400, t0 + 0.3);
      gain.gain.setValueAtTime(0.12, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
      src.connect(filter).connect(gain).connect(ac.destination);
      src.start(t0);
      break;
    }
  }
}

/* ---------------- Speech (read aloud) ---------------- */

export function speechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/** Speak text. Long text is split into sentences so it can be paused and stopped reliably. */
export function speak(text: string, { rate = 1, interrupt = true }: { rate?: number; interrupt?: boolean } = {}) {
  if (!speechSupported() || !text.trim()) return;
  const synth = window.speechSynthesis;
  if (interrupt) synth.cancel();
  const chunks = text
    .replace(/\s+/g, ' ')
    .match(/[^.!?]+[.!?]*/g) ?? [text];
  for (const chunk of chunks) {
    const u = new SpeechSynthesisUtterance(chunk.trim());
    u.rate = rate;
    u.lang = document.documentElement.lang || 'en';
    synth.speak(u);
  }
}

export function stopSpeaking() {
  if (speechSupported()) window.speechSynthesis.cancel();
}
