'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { gsap } from 'gsap';
import { ArrowRight, ChevronDown, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import SplitText from '@/components/reactbits/SplitText';
import ShinyText from '@/components/reactbits/ShinyText';
import { Magnetic } from '@/components/motion/Magnetic';
import { prefersReducedMotion } from '@/lib/motion';
import { useTheme } from '@/components/providers/ThemeProvider';
import type { RestaurantSettings } from '@/types';

/** Decorative food that floats and follows the mouse at different depths (parallax). */
const FLOATERS = [
  { emoji: '🍛', className: 'left-[6%] top-[18%] text-5xl', depth: 40, delay: '0s' },
  { emoji: '🥘', className: 'right-[8%] top-[14%] text-6xl', depth: 60, delay: '1.2s' },
  { emoji: '🍢', className: 'left-[12%] bottom-[18%] text-4xl', depth: 25, delay: '2.1s' },
  { emoji: '🫓', className: 'right-[14%] bottom-[22%] text-5xl', depth: 50, delay: '0.6s' },
  { emoji: '🌶️', className: 'left-[28%] top-[8%] text-3xl', depth: 20, delay: '1.8s' },
  { emoji: '🥤', className: 'right-[30%] bottom-[8%] text-4xl', depth: 35, delay: '2.6s' },
];

export function HeroSection({ settings }: { settings: RestaurantSettings | null }) {
  const sectionRef = useRef<HTMLElement>(null);
  const { resolvedTheme } = useTheme();

  const eyebrow = settings?.heroEyebrow ?? 'Premium Dining Experience';
  const title = settings?.heroTitle ?? 'Taste the Extraordinary';
  const subtitle =
    settings?.heroSubtitle ??
    `${settings?.tagline ?? 'Authentic Pakistani Cuisine'}. Order dine-in, takeaway, or delivery with real-time tracking and seamless payments.`;

  // Last word gets the animated gradient ("Taste the Extraordinary").
  const titleParts = title.trim().split(/\s+/);
  const accent = titleParts.length > 1 ? titleParts[titleParts.length - 1] : '';
  const lead = titleParts.length > 1 ? titleParts.slice(0, -1).join(' ') : title;

  // Mouse parallax: each floater moves by its own depth.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || prefersReducedMotion()) return;
    const items = [...section.querySelectorAll<HTMLElement>('[data-depth]')].map((el) => ({
      depth: Number(el.dataset.depth),
      x: gsap.quickTo(el, 'x', { duration: 0.8, ease: 'power3.out' }),
      y: gsap.quickTo(el, 'y', { duration: 0.8, ease: 'power3.out' }),
    }));
    const onMove = (e: PointerEvent) => {
      const r = section.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      items.forEach((item) => {
        item.x(-nx * item.depth);
        item.y(-ny * item.depth);
      });
    };
    section.addEventListener('pointermove', onMove);
    return () => section.removeEventListener('pointermove', onMove);
  }, []);

  return (
    <section ref={sectionRef} className="relative overflow-hidden">
      {/* Aurora background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-violet-600/10 via-transparent to-indigo-600/10" />
        <div className="animate-blob absolute -right-24 -top-24 h-[28rem] w-[28rem] rounded-full bg-violet-500/25 blur-3xl" />
        <div className="animate-blob absolute -bottom-32 -left-24 h-[26rem] w-[26rem] rounded-full bg-indigo-500/25 blur-3xl [animation-delay:-5s]" />
        <div className="animate-blob absolute left-1/3 top-1/4 h-72 w-72 rounded-full bg-pink-500/15 blur-3xl [animation-delay:-9s]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0,var(--background)_75%)]" />
        <div className="absolute inset-0 opacity-[0.15] [background-image:linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />
      </div>

      {/* Floating food (decorative) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden select-none md:block">
        {FLOATERS.map((f) => (
          <div key={f.emoji} data-depth={f.depth} className={`absolute ${f.className}`}>
            <span className="animate-float inline-block drop-shadow-xl" style={{ animationDelay: f.delay }}>
              {f.emoji}
            </span>
          </div>
        ))}
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-36">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50/80 px-4 py-1.5 text-sm font-medium backdrop-blur animate-in fade-in zoom-in-50 duration-700 dark:border-violet-800 dark:bg-violet-950/80">
            <Sparkles className="h-4 w-4 text-violet-700 dark:text-violet-300" aria-hidden="true" />
            <ShinyText
              text={eyebrow}
              color={resolvedTheme === 'dark' ? '#c4b5fd' : '#6d28d9'}
              shineColor={resolvedTheme === 'dark' ? '#ffffff' : '#f0abfc'}
              speed={2.6}
              delay={1.2}
            />
          </div>

          <h1 className="text-5xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
            <SplitText
              text={lead}
              tag="span"
              splitType="chars"
              effect="rise"
              trigger="load"
              delay={35}
              duration={0.9}
              hoverEffect="wave"
              className="mr-[0.25em]"
            />
            {accent && (
              <span className="text-gradient-animate inline-block animate-in fade-in zoom-in-75 slide-in-from-bottom-6 fill-mode-both duration-1000 [animation-delay:700ms]">
                {accent}
              </span>
            )}
          </h1>

          <p className="mt-6 text-lg text-muted-foreground animate-in fade-in slide-in-from-bottom-4 fill-mode-both duration-1000 [animation-delay:900ms] sm:text-xl">
            {subtitle}
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 animate-in fade-in slide-in-from-bottom-4 fill-mode-both duration-1000 [animation-delay:1100ms] sm:flex-row">
            <Magnetic>
              <Button size="lg" className="h-12 bg-gradient-to-r from-violet-600 to-indigo-600 px-8 text-base" asChild>
                <Link href="/menu">
                  Explore Menu
                  <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </Button>
            </Magnetic>
            <Magnetic>
              <Button size="lg" variant="outline" className="h-12 bg-background/60 px-8 text-base backdrop-blur" asChild>
                <Link href="/signup">Create account</Link>
              </Button>
            </Magnetic>
          </div>
        </div>

        <a
          href="#featured"
          className="mx-auto mt-16 flex w-fit flex-col items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          Scroll to explore
          <ChevronDown className="h-5 w-5 motion-safe:animate-bounce" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
