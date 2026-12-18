'use client';

import SpotlightCard from '@/components/reactbits/SpotlightCard';
import { useTheme } from '@/components/providers/ThemeProvider';
import { cn } from '@/lib/utils';

/** React Bits SpotlightCard that follows the site's light/dark theme and card colour. */
export function ThemedSpotlight({
  children,
  className,
  color,
}: {
  children: React.ReactNode;
  className?: string;
  color?: string;
}) {
  const { resolvedTheme } = useTheme();
  return (
    <SpotlightCard
      theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
      spotlightColor={color ?? (resolvedTheme === 'dark' ? '#a78bfa' : '#7c3aed')}
      intensity={resolvedTheme === 'dark' ? 0.22 : 0.5}
      proximity={0}
      className={cn('!p-0 border', className)}
      style={{ '--spotlight-card-surface': 'var(--card)' } as React.CSSProperties}
    >
      {children}
    </SpotlightCard>
  );
}
