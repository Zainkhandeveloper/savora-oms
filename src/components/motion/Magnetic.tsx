'use client';

import Magnet from '@/components/reactbits/Magnet';
import { useA11y } from '@/components/providers/A11yProvider';

/** React Bits Magnet: the wrapped button is pulled towards the pointer as it gets close. */
export function Magnetic({ children, strength = 3 }: { children: React.ReactNode; strength?: number }) {
  const { prefs } = useA11y();
  return (
    <Magnet padding={70} magnetStrength={strength} maxOffset={18} tilt={6} scale={1.04} disabled={prefs.reduceMotion}>
      {children}
    </Magnet>
  );
}
