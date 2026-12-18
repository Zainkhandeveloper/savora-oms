'use client';

/**
 * Site-wide scroll animations driven by GSAP ScrollTrigger.
 *
 * Any element (server or client component) opts in with data attributes, so pages stay
 * server-rendered and only this one component ships the animation code:
 *   data-reveal="up|down|left|right|scale|blur|flip"   element animates in when scrolled to
 *   data-reveal-stagger="up|scale|..."                  its children animate in one after another
 *   data-parallax="0.2"                                 moves at a different speed while scrolling
 *   data-count-up                                       number counts up from 0 (keeps "Rs." / "%" etc.)
 *   data-scrub-scale                                    grows from 85% to 100% as it scrolls into view
 *
 * HCI: nothing is hidden when motion is reduced (OS setting or the site's own toggle);
 * if JavaScript never runs, CSS reveals everything after a short delay.
 */
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUp } from 'lucide-react';
import { prefersReducedMotion } from '@/lib/motion';
import { playSound } from '@/lib/sound';

gsap.registerPlugin(ScrollTrigger);

const FROM: Record<string, gsap.TweenVars> = {
  up: { y: 60, opacity: 0 },
  down: { y: -60, opacity: 0 },
  left: { x: -80, opacity: 0 },
  right: { x: 80, opacity: 0 },
  scale: { scale: 0.8, opacity: 0 },
  blur: { opacity: 0, filter: 'blur(14px)', y: 20 },
  flip: { rotationX: -75, opacity: 0, transformPerspective: 900, transformOrigin: '50% 0%' },
};

function fromVars(kind: string | undefined) {
  return FROM[kind ?? 'up'] ?? FROM.up;
}

function setupReveal(el: HTMLElement) {
  const delay = Number(el.dataset.revealDelay ?? 0);
  gsap.fromTo(el, fromVars(el.dataset.reveal), {
    x: 0,
    y: 0,
    scale: 1,
    rotationX: 0,
    opacity: 1,
    filter: 'blur(0px)',
    duration: 1,
    delay,
    ease: 'power3.out',
    clearProps: 'filter,transform',
    scrollTrigger: { trigger: el, start: 'top 88%', once: true },
  });
}

function setupStagger(container: HTMLElement) {
  const items = [...container.children] as HTMLElement[];
  if (!items.length) return;
  gsap.fromTo(items, fromVars(container.dataset.revealStagger), {
    x: 0,
    y: 0,
    scale: 1,
    rotationX: 0,
    opacity: 1,
    filter: 'blur(0px)',
    duration: 0.8,
    ease: 'back.out(1.4)',
    stagger: { each: 0.08, from: 'start' },
    clearProps: 'filter,transform',
    scrollTrigger: { trigger: container, start: 'top 90%', once: true },
  });
}

function setupParallax(el: HTMLElement) {
  const speed = Number(el.dataset.parallax ?? 0.2);
  gsap.fromTo(
    el,
    { yPercent: -speed * 50 },
    {
      yPercent: speed * 50,
      ease: 'none',
      scrollTrigger: { trigger: el.parentElement ?? el, start: 'top bottom', end: 'bottom top', scrub: true },
    },
  );
}

function setupScrubScale(el: HTMLElement) {
  gsap.fromTo(
    el,
    { scale: 0.85, borderRadius: '3rem' },
    {
      scale: 1,
      borderRadius: '1.5rem',
      ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 35%', scrub: 0.6 },
    },
  );
}

function setupCountUp(el: HTMLElement) {
  const original = el.textContent ?? '';
  const match = original.match(/-?[\d,]+(\.\d+)?/);
  if (!match) return;
  const target = Number(match[0].replace(/,/g, ''));
  if (!Number.isFinite(target)) return;
  const decimals = match[1] ? match[1].length - 1 : 0;
  const [before, after] = [original.slice(0, match.index), original.slice((match.index ?? 0) + match[0].length)];
  const counter = { value: 0 };
  // Screen readers get the final value straight away; only the visible digits animate.
  el.setAttribute('aria-label', original.trim());
  gsap.to(counter, {
    value: target,
    duration: 1.8,
    ease: 'power2.out',
    scrollTrigger: { trigger: el, start: 'top 92%', once: true },
    onUpdate: () => {
      el.textContent = `${before}${counter.value.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}${after}`;
    },
    onComplete: () => {
      el.textContent = original;
    },
  });
}

function scan(root: ParentNode) {
  const reduce = prefersReducedMotion();
  root.querySelectorAll<HTMLElement>('[data-reveal]:not([data-fx-done])').forEach((el) => {
    el.dataset.fxDone = '';
    if (!reduce) setupReveal(el);
  });
  root.querySelectorAll<HTMLElement>('[data-reveal-stagger]:not([data-fx-done])').forEach((el) => {
    el.dataset.fxDone = '';
    if (!reduce) setupStagger(el);
  });
  root.querySelectorAll<HTMLElement>('[data-parallax]:not([data-fx-done])').forEach((el) => {
    el.dataset.fxDone = '';
    if (!reduce) setupParallax(el);
  });
  root.querySelectorAll<HTMLElement>('[data-scrub-scale]:not([data-fx-done])').forEach((el) => {
    el.dataset.fxDone = '';
    if (!reduce) setupScrubScale(el);
  });
  root.querySelectorAll<HTMLElement>('[data-count-up]:not([data-fx-done])').forEach((el) => {
    el.dataset.fxDone = '';
    if (!reduce) setupCountUp(el);
  });
}

export function ScrollAnimations() {
  const pathname = usePathname();
  const barRef = useRef<HTMLDivElement>(null);
  const [showTop, setShowTop] = useState(false);

  // Scan on every page change, and whenever new content appears (e.g. menu loaded by fetch).
  useEffect(() => {
    scan(document);
    let timer = 0;
    const observer = new MutationObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        scan(document);
        ScrollTrigger.refresh();
      }, 120);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 300);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      window.clearTimeout(refresh);
    };
  }, [pathname]);

  // Scroll progress bar + back-to-top visibility.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? window.scrollY / max : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
      setShowTop(window.scrollY > window.innerHeight * 0.8);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, [pathname]);

  // Material-style ripple from the exact point of the click, on every button.
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (prefersReducedMotion()) return;
      const btn = (e.target as Element | null)?.closest<HTMLElement>('[data-slot="button"]:not(:disabled)');
      if (!btn || btn.dataset.noRipple !== undefined) return;
      const rect = btn.getBoundingClientRect();
      if (getComputedStyle(btn).position === 'static') btn.style.position = 'relative';
      const clip = document.createElement('span');
      clip.className = 'ripple-clip';
      clip.setAttribute('aria-hidden', 'true');
      const dot = document.createElement('span');
      dot.className = 'ripple-dot';
      const size = Math.max(rect.width, rect.height) * 2.2;
      Object.assign(dot.style, {
        width: `${size}px`,
        height: `${size}px`,
        left: `${e.clientX - rect.left - size / 2}px`,
        top: `${e.clientY - rect.top - size / 2}px`,
      });
      clip.appendChild(dot);
      btn.appendChild(clip);
      dot.addEventListener('animationend', () => clip.remove(), { once: true });
    };
    document.addEventListener('pointerdown', onDown, { passive: true });
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);

  return (
    <>
      <div className="scroll-progress" aria-hidden="true">
        <div ref={barRef} className="scroll-progress-bar" />
      </div>
      <button
        type="button"
        aria-label="Back to top"
        title="Back to top"
        tabIndex={showTop ? 0 : -1}
        aria-hidden={!showTop}
        onClick={() => {
          playSound('whoosh');
          window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        }}
        className={`fixed bottom-5 right-5 z-[60] flex h-12 w-12 items-center justify-center rounded-full border bg-background/90 shadow-xl backdrop-blur transition-all duration-500 hover:-translate-y-1 hover:border-violet-500 ${
          showTop ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-16 opacity-0'
        }`}
      >
        <ArrowUp className="h-5 w-5" aria-hidden="true" />
      </button>
    </>
  );
}
