/**
 * Accessibility preferences (HCI: flexibility & user control, Universal Design).
 * Saved in localStorage and mirrored onto <html> as data-* attributes, which the CSS in
 * globals.css reacts to. The same code runs in an inline <head> script before the first
 * paint, so the page never flashes in the wrong mode.
 */

export type ColorVision = 'default' | 'red-green' | 'blue-yellow' | 'mono';
export type Simulation = 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';
export type TextScale = '100' | '115' | '130';

export interface A11yPrefs {
  /** Colour-blind friendly palette (fix). */
  colorVision: ColorVision;
  /** Preview the site as a colour-blind person sees it (testing aid). */
  simulate: Simulation;
  highContrast: boolean;
  textScale: TextScale;
  /** WCAG 1.4.12 text spacing: helps dyslexia and low vision. */
  readableSpacing: boolean;
  underlineLinks: boolean;
  bigCursor: boolean;
  readingGuide: boolean;
  reduceMotion: boolean;
  soundEffects: boolean;
  /** Speak pop-up notifications aloud. */
  speakAlerts: boolean;
}

export const A11Y_STORAGE_KEY = 'savora-a11y';

export const DEFAULT_PREFS: A11yPrefs = {
  colorVision: 'default',
  simulate: 'none',
  highContrast: false,
  textScale: '100',
  readableSpacing: false,
  underlineLinks: false,
  bigCursor: false,
  readingGuide: false,
  reduceMotion: false,
  soundEffects: false,
  speakAlerts: false,
};

export function parsePrefs(raw: string | null): A11yPrefs {
  if (!raw) return DEFAULT_PREFS;
  try {
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<A11yPrefs>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

/** The data-* attributes written on <html> for a set of preferences. */
export function prefsToAttributes(p: A11yPrefs): Record<string, string | null> {
  return {
    'data-cvd': p.colorVision === 'default' ? null : p.colorVision,
    'data-sim': p.simulate === 'none' ? null : p.simulate,
    'data-contrast': p.highContrast ? 'high' : null,
    'data-text': p.textScale === '100' ? null : p.textScale,
    'data-spacing': p.readableSpacing ? 'wide' : null,
    'data-links': p.underlineLinks ? 'underline' : null,
    'data-cursor': p.bigCursor ? 'big' : null,
    'data-motion': p.reduceMotion ? 'reduce' : null,
    'data-sound': p.soundEffects ? 'on' : null,
  };
}

export function applyPrefs(p: A11yPrefs) {
  const root = document.documentElement;
  for (const [name, value] of Object.entries(prefsToAttributes(p))) {
    if (value === null) root.removeAttribute(name);
    else root.setAttribute(name, value);
  }
  // "motion-ok" lets CSS hide scroll-reveal elements before GSAP animates them in.
  const osReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.toggle('motion-ok', !p.reduceMotion && !osReduce);
}

/** Inline <head> script: same mapping as prefsToAttributes, without React. */
export const a11yInitScript = `(function(){try{var p=JSON.parse(localStorage.getItem('${A11Y_STORAGE_KEY}')||'{}');var r=document.documentElement;function s(n,v){if(v)r.setAttribute(n,v);}
if(p.colorVision&&p.colorVision!=='default')s('data-cvd',p.colorVision);
if(p.simulate&&p.simulate!=='none')s('data-sim',p.simulate);
if(p.highContrast)s('data-contrast','high');
if(p.textScale&&p.textScale!=='100')s('data-text',p.textScale);
if(p.readableSpacing)s('data-spacing','wide');
if(p.underlineLinks)s('data-links','underline');
if(p.bigCursor)s('data-cursor','big');
if(p.reduceMotion)s('data-motion','reduce');
if(p.soundEffects)s('data-sound','on');
var m=p.reduceMotion||window.matchMedia('(prefers-reduced-motion: reduce)').matches;if(!m)r.classList.add('motion-ok');}catch(_){}})();`;
