'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import {
  A11Y_STORAGE_KEY,
  DEFAULT_PREFS,
  applyPrefs,
  parsePrefs,
  type A11yPrefs,
} from '@/lib/a11y-prefs';
import { playSound, soundEnabled, speak } from '@/lib/sound';

interface A11yContextValue {
  prefs: A11yPrefs;
  setPref: <K extends keyof A11yPrefs>(key: K, value: A11yPrefs[K]) => void;
  reset: () => void;
}

const A11yContext = createContext<A11yContextValue>({
  prefs: DEFAULT_PREFS,
  setPref: () => {},
  reset: () => {},
});

export function useA11y() {
  return useContext(A11yContext);
}

/* ---- tiny external store over localStorage (same pattern as the theme) ---- */
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedPrefs: A11yPrefs = DEFAULT_PREFS;

function read(): A11yPrefs {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(A11Y_STORAGE_KEY);
  } catch {
    /* storage blocked */
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedPrefs = parsePrefs(raw);
  }
  return cachedPrefs;
}

function write(next: A11yPrefs) {
  try {
    localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(next));
  } catch {
    cachedRaw = JSON.stringify(next);
    cachedPrefs = next;
  }
  applyPrefs(next);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== A11Y_STORAGE_KEY) return;
    applyPrefs(read());
    listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function A11yProvider({ children }: { children: React.ReactNode }) {
  const prefs = useSyncExternalStore(subscribe, read, () => DEFAULT_PREFS);

  const setPref = useCallback(<K extends keyof A11yPrefs>(key: K, value: A11yPrefs[K]) => {
    write({ ...read(), [key]: value });
  }, []);
  const reset = useCallback(() => write(DEFAULT_PREFS), []);

  const value = useMemo(() => ({ prefs, setPref, reset }), [prefs, setPref, reset]);

  return (
    <A11yContext.Provider value={value}>
      {children}
      <ColorVisionFilters />
      <FeedbackListeners speakAlerts={prefs.speakAlerts} />
    </A11yContext.Provider>
  );
}

/**
 * SVG colour matrices used by "Simulate colour blindness" (html[data-sim] in globals.css).
 * Matrices: Machado, Oliveira & Fernandes (2009), severity 1.0.
 */
function ColorVisionFilters() {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" style={{ position: 'absolute' }}>
      <filter id="cvd-protanopia">
        <feColorMatrix values="0.152 1.053 -0.205 0 0  0.115 0.786 0.099 0 0  -0.004 -0.048 1.052 0 0  0 0 0 1 0" />
      </filter>
      <filter id="cvd-deuteranopia">
        <feColorMatrix values="0.367 0.861 -0.228 0 0  0.280 0.673 0.047 0 0  -0.012 0.043 0.969 0 0  0 0 0 1 0" />
      </filter>
      <filter id="cvd-tritanopia">
        <feColorMatrix values="1.256 -0.077 -0.179 0 0  -0.078 0.931 0.148 0 0  0.005 0.691 0.304 0 0  0 0 0 1 0" />
      </filter>
      <filter id="cvd-achromatopsia">
        <feColorMatrix type="saturate" values="0" />
      </filter>
    </svg>
  );
}

/**
 * Global, delegated listeners (no changes needed in the 30+ places that use toasts):
 * - a soft click sound on buttons, when sound effects are on;
 * - success / error sounds when a toast appears;
 * - toasts read aloud when "Read notifications aloud" is on.
 */
function FeedbackListeners({ speakAlerts }: { speakAlerts: boolean }) {
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (!soundEnabled()) return;
      const target = e.target as Element | null;
      if (target?.closest('button:not(:disabled), [role="button"], a[data-slot="button"], [role="switch"]')) {
        playSound('click');
      }
    };
    document.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });

    const seen = new WeakSet<Element>();
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;
          const toast = node.matches('[data-sonner-toast]') ? node : node.querySelector('[data-sonner-toast]');
          if (!toast || seen.has(toast)) return;
          seen.add(toast);
          const type = toast.getAttribute('data-type');
          if (type === 'success') playSound('success');
          else if (type === 'error') playSound('error');
          else playSound('notify');
          if (speakAlerts) {
            const text = toast.querySelector('[data-title]')?.textContent ?? toast.textContent ?? '';
            const desc = toast.querySelector('[data-description]')?.textContent ?? '';
            speak(`${type === 'error' ? 'Error. ' : ''}${text}. ${desc}`, { interrupt: false });
          }
        });
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      document.removeEventListener('pointerdown', onPointerDown, { capture: true });
      observer.disconnect();
    };
  }, [speakAlerts]);

  return null;
}
