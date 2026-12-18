/**
 * HCI: one place that decides whether to animate.
 * Animations are switched off when EITHER the operating system asks for reduced motion
 * OR the user turned on "Reduce motion" in the site's Accessibility panel
 * (stored as data-motion="reduce" on <html>).
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true;
  if (document.documentElement.dataset.motion === 'reduce') return true;
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}
