'use client';

import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/components/providers/ThemeProvider';
import { cn } from '@/lib/utils';
import { prefersReducedMotion } from '@/lib/motion';
import { playSound } from '@/lib/sound';

/**
 * Light / dark switch.
 * HCI: the label names the action ("Switch to dark mode"), and the icon is drawn by
 * CSS from the <html> class,
 * so the right icon shows on the first paint (no flicker before hydration).
 */
export function ThemeToggle({
  className,
  showLabel = false,
}: {
  className?: string;
  /** Show the text next to the icon (used in the sidebar and mobile menu). */
  showLabel?: boolean;
}) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  // The new theme spreads out in a circle from the button (View Transitions API).
  // Browsers without it, or users who prefer reduced motion, get an instant switch.
  const onToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    playSound('toggle');
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    if (!doc.startViewTransition || prefersReducedMotion()) {
      toggleTheme();
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX || rect.left + rect.width / 2;
    const y = e.clientY || rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const transition = doc.startViewTransition(() => toggleTheme());
    transition.ready
      .then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 650, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
        );
      })
      .catch(() => {});
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size={showLabel ? 'default' : 'icon'}
      onClick={onToggle}
      aria-label={label}
      title={label}
      suppressHydrationWarning
      className={cn('group/theme', showLabel && 'justify-start gap-3', className)}
    >
      <Sun className="hidden h-5 w-5 transition-transform duration-500 group-hover/theme:rotate-90 dark:block" aria-hidden="true" />
      <Moon className="h-5 w-5 transition-transform duration-500 group-hover/theme:-rotate-12 group-hover/theme:scale-110 dark:hidden" aria-hidden="true" />
      {showLabel && (
        <span>
          <span className="dark:hidden">Dark mode</span>
          <span className="hidden dark:inline">Light mode</span>
        </span>
      )}
    </Button>
  );
}
