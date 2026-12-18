'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { playSound, speak, stopSpeaking } from '@/lib/sound';

/* Minimal typings for the (prefixed) Web Speech recognition API. */
interface RecognitionResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
}
type RecognitionCtor = new () => Recognition;

function getRecognition(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function voiceSupported() {
  return getRecognition() !== null;
}

const PAGES: [RegExp, string, string][] = [
  [/\b(home|start)\b/, '/', 'Home'],
  [/\bmenu\b/, '/menu', 'Menu'],
  [/\brestaurants?\b/, '/restaurants', 'Restaurants'],
  [/\b(cart|basket|bag)\b/, '/cart', 'Cart'],
  [/\b(check ?out|pay)\b/, '/checkout', 'Checkout'],
  [/\b(my )?orders?\b/, '/dashboard/orders', 'My orders'],
  [/\b(favou?rites?)\b/, '/dashboard/favorites', 'Favourites'],
  [/\b(account|dashboard|profile)\b/, '/dashboard', 'My account'],
  [/\babout\b/, '/about', 'About'],
  [/\bcontact\b/, '/contact', 'Contact'],
  [/\b(sign ?in|log ?in)\b/, '/login', 'Sign in'],
  [/\b(sign ?up|register|create account)\b/, '/signup', 'Create account'],
];

export const VOICE_HELP = [
  '“Go to menu”, “open cart”, “restaurants”, “my orders”, “checkout”',
  '“Search biryani”',
  '“Scroll down”, “scroll up”, “top”, “bottom”',
  '“Dark mode”, “light mode”',
  '“Bigger text”, “smaller text”',
  '“Read page”, “stop reading”',
  '“Help”',
];

export interface VoiceActions {
  setDark: (dark: boolean) => void;
  changeText: (direction: 1 | -1) => void;
  readPage: () => void;
}

/**
 * HCI (flexibility, Universal Design): hands-free navigation with spoken commands.
 * Works in Chrome / Edge / Safari (Web Speech API); the button is hidden elsewhere.
 */
export function useVoiceCommands(actions: VoiceActions) {
  const router = useRouter();
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const recognitionRef = useRef<Recognition | null>(null);
  const actionsRef = useRef(actions);
  useEffect(() => {
    actionsRef.current = actions;
  });

  const run = useCallback(
    (raw: string) => {
      const said = raw.toLowerCase().trim();
      const done = (message: string) => {
        playSound('pop', true);
        toast.success(`Voice: ${message}`, { duration: 2500 });
      };

      const search = said.match(/^(search|find|look for)\s+(.+)$/);
      if (search) {
        router.push(`/menu?q=${encodeURIComponent(search[2])}`);
        return done(`searching for “${search[2]}”`);
      }
      if (/\bhelp\b|what can i say/.test(said)) {
        speak(`You can say: ${VOICE_HELP.join('. ').replace(/[“”]/g, '')}`);
        return done('help');
      }
      if (/\bdark\b/.test(said)) {
        actionsRef.current.setDark(true);
        return done('dark mode');
      }
      if (/\blight\b/.test(said)) {
        actionsRef.current.setDark(false);
        return done('light mode');
      }
      if (/\b(bigger|larger|increase)\b/.test(said)) {
        actionsRef.current.changeText(1);
        return done('bigger text');
      }
      if (/\b(smaller|decrease)\b/.test(said)) {
        actionsRef.current.changeText(-1);
        return done('smaller text');
      }
      if (/\bstop\b/.test(said)) {
        stopSpeaking();
        return done('stopped reading');
      }
      if (/\bread\b/.test(said)) {
        actionsRef.current.readPage();
        return done('reading the page');
      }
      // Pages before scrolling, so "sign up" opens sign-up instead of scrolling up.
      for (const [pattern, href, label] of PAGES) {
        if (pattern.test(said)) {
          router.push(href);
          return done(`opening ${label}`);
        }
      }
      if (/\bscroll down|down\b/.test(said)) {
        window.scrollBy({ top: window.innerHeight * 0.8, behavior: 'smooth' });
        return done('scrolled down');
      }
      if (/\bscroll up|up\b/.test(said)) {
        window.scrollBy({ top: -window.innerHeight * 0.8, behavior: 'smooth' });
        return done('scrolled up');
      }
      if (/\btop\b/.test(said)) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return done('top of page');
      }
      if (/\bbottom\b/.test(said)) {
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
        return done('bottom of page');
      }
      playSound('error', true);
      toast.error(`Sorry, I didn’t understand “${raw}”. Say “help” to hear the commands.`);
    },
    [router],
  );

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  const start = useCallback(() => {
    const Ctor = getRecognition();
    if (!Ctor) {
      toast.error('Voice commands need Chrome, Edge or Safari.');
      return;
    }
    recognitionRef.current?.stop();
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e) => {
      const result = e.results[e.results.length - 1];
      const text = result[0].transcript;
      setTranscript(text);
      if (result.isFinal) run(text);
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed') toast.error('Allow microphone access to use voice commands.');
      else if (e.error !== 'aborted' && e.error !== 'no-speech') toast.error('Voice command failed. Please try again.');
    };
    rec.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };
    recognitionRef.current = rec;
    setTranscript('');
    setListening(true);
    playSound('toggle', true);
    rec.start();
  }, [run]);

  useEffect(() => () => recognitionRef.current?.stop(), []);

  return { listening, transcript, start, stop };
}
