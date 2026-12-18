'use client';

import { useEffect, useRef } from 'react';

/**
 * HCI (cognitive accessibility): a reading ruler. The area above and below the pointer is
 * dimmed, leaving a clear band that helps people with dyslexia or attention difficulties
 * keep their place in a line of text. Pointer-events are off, so it never blocks clicks.
 */
export function ReadingGuide() {
  const topRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    let y = window.innerHeight / 2;
    const BAND = 56;
    const paint = () => {
      raf = 0;
      if (topRef.current) topRef.current.style.height = `${Math.max(0, y - BAND / 2)}px`;
      if (bottomRef.current) bottomRef.current.style.top = `${y + BAND / 2}px`;
    };
    const onMove = (e: PointerEvent) => {
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[70]">
      <div ref={topRef} className="absolute inset-x-0 top-0 border-b-2 border-amber-400 bg-black/45" />
      <div ref={bottomRef} className="absolute inset-x-0 bottom-0 border-t-2 border-amber-400 bg-black/45" />
    </div>
  );
}
