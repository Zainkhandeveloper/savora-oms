'use client';

import { Toaster } from '@/components/ui/sonner';
import { ConfirmProvider } from '@/components/shared/ConfirmDialog';
import { A11yProvider, useA11y } from '@/components/providers/A11yProvider';
import { AccessibilityPanel } from '@/components/a11y/AccessibilityPanel';
import { ScrollAnimations } from '@/components/motion/ScrollAnimations';
import ClickSpark from '@/components/reactbits/ClickSpark';

/** React Bits ClickSpark around the whole app: every click sends out a small burst of sparks. */
function Sparks({ children }: { children: React.ReactNode }) {
  const { prefs } = useA11y();
  return (
    <ClickSpark
      sparkColor={['#8b5cf6', '#6366f1', '#f59e0b', '#ec4899']}
      sparkSize={11}
      sparkRadius={26}
      sparkCount={10}
      duration={480}
      shape="star"
      ring
      disabled={prefs.reduceMotion}
      className="!h-auto min-h-screen"
    >
      {children}
    </ClickSpark>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    // HCI: every animation below respects "reduce motion" (OS setting or the site's own toggle).
    <A11yProvider>
      <ConfirmProvider>
        <Sparks>{children}</Sparks>
      </ConfirmProvider>
      <ScrollAnimations />
      <AccessibilityPanel />
      {/* HCI: toasts stay longer and can be closed, so slower readers don't miss them */}
      <Toaster richColors closeButton position="top-right" duration={6000} />
    </A11yProvider>
  );
}
