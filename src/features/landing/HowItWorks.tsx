'use client';

import { useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Search, ShoppingBag, CreditCard, BellRing } from 'lucide-react';
import { prefersReducedMotion } from '@/lib/motion';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const STEPS = [
  { icon: Search, title: 'Find your dish', text: 'Search the menu or pick a restaurant. Filters and categories help you decide fast.', color: 'from-violet-600 to-indigo-600' },
  { icon: ShoppingBag, title: 'Add to cart', text: 'One tap adds it. Watch it fly into your cart, and change quantities any time.', color: 'from-pink-600 to-violet-600' },
  { icon: CreditCard, title: 'Pay your way', text: 'Card, cash at the counter or cash on delivery. The total is shown before you pay.', color: 'from-amber-500 to-pink-600' },
  { icon: BellRing, title: 'Track it live', text: 'See every step, from confirmed to ready, with clear icons, words and sound.', color: 'from-emerald-600 to-sky-600' },
];

/**
 * Desktop: the section pins and the steps slide sideways as you scroll down (GSAP ScrollTrigger
 * pin + scrub), with a progress line. Mobile or reduced motion: a normal vertical list.
 */
export function HowItWorks() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLOListElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        const track = trackRef.current;
        const section = sectionRef.current;
        if (!track || !section) return;
        const distance = () => track.scrollWidth - section.clientWidth + 64;
        const tween = gsap.to(track, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () => `+=${distance()}`,
            scrub: 0.8,
            pin: true,
            invalidateOnRefresh: true,
          },
        });
        gsap.fromTo(lineRef.current, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: section, start: 'top top', end: () => `+=${distance()}`, scrub: true } });
        // Each card pops as it slides into the middle of the screen.
        gsap.utils.toArray<HTMLElement>('[data-step]').forEach((card) => {
          gsap.fromTo(
            card,
            { scale: 0.85, opacity: 0.35, rotate: -3 },
            {
              scale: 1,
              opacity: 1,
              rotate: 0,
              ease: 'power2.out',
              scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 85%', end: 'left 45%', scrub: true },
            },
          );
        });
      });
      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} aria-labelledby="how-title" className="relative overflow-hidden py-20 lg:flex lg:min-h-screen lg:flex-col lg:justify-center">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-violet-700 dark:text-violet-300">How it works</p>
        <h2 id="how-title" data-reveal="up" className="mt-2 text-3xl font-bold tracking-tight sm:text-5xl">
          From craving to table in <span className="text-gradient-animate">4 steps</span>
        </h2>
        <div className="mt-6 hidden h-1 overflow-hidden rounded-full bg-muted lg:block" aria-hidden="true">
          <div ref={lineRef} className="h-full origin-left scale-x-0 rounded-full bg-gradient-to-r from-violet-600 via-pink-500 to-amber-500" />
        </div>
      </div>
      <ol
        ref={trackRef}
        className="mx-auto mt-10 grid max-w-7xl gap-6 px-4 sm:grid-cols-2 sm:px-6 lg:mx-0 lg:flex lg:w-max lg:max-w-none lg:gap-8 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:pr-24"
      >
        {STEPS.map(({ icon: Icon, title, text, color }, i) => (
          <li
            key={title}
            data-step
            className="relative flex flex-col overflow-hidden rounded-3xl border bg-card p-8 shadow-xl lg:h-[24rem] lg:w-[26rem]"
          >
            <span aria-hidden="true" className="absolute -right-4 -top-8 text-[9rem] font-black leading-none text-muted/80 select-none">
              {i + 1}
            </span>
            <span className={`relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${color} text-white shadow-lg`}>
              <Icon className="h-8 w-8" aria-hidden="true" />
            </span>
            <h3 className="relative mt-8 text-2xl font-bold">
              <span className="sr-only">Step {i + 1}: </span>
              {title}
            </h3>
            <p className="relative mt-3 text-lg text-muted-foreground">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
