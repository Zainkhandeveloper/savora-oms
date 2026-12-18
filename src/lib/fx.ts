'use client';

/**
 * Context-aware micro-animations (HCI: feedback & visibility of system status).
 * Each one shows WHAT happened and WHERE: a dish flies into the cart, a heart bursts when
 * saved, confetti when an order is placed. All are decorative (aria-hidden), the real
 * feedback is still announced by toasts / live regions, and all are skipped when the
 * user prefers reduced motion.
 */
import { gsap } from 'gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { playSound } from '@/lib/sound';

function layer() {
  let el = document.getElementById('fx-layer');
  if (!el) {
    el = document.createElement('div');
    el.id = 'fx-layer';
    el.setAttribute('aria-hidden', 'true');
    Object.assign(el.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '80', overflow: 'hidden' });
    document.body.appendChild(el);
  }
  return el;
}

function center(el: Element) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
}

/** Bounce the cart icon(s) and pop the item-count badge. */
export function bounceCart() {
  document.querySelectorAll<HTMLElement>('[data-cart-target]').forEach((cart) => {
    if (prefersReducedMotion()) return;
    gsap.fromTo(cart, { scale: 1 }, { scale: 1.35, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' });
    gsap.fromTo(cart, { rotate: 0 }, { keyframes: { rotate: [0, -14, 12, -8, 6, 0] }, duration: 0.6, ease: 'none' });
  });
}

/**
 * A copy of the dish image flies along a curve into the cart icon, shrinking and spinning,
 * then the cart bounces. Falls back to just bouncing the cart if the image isn't found.
 */
export function flyToCart(source: Element | null, imageSrc?: string) {
  playSound('pop');
  const target = [...document.querySelectorAll('[data-cart-target]')].find((el) => el.getBoundingClientRect().width > 0);
  if (prefersReducedMotion() || !source || !target) {
    bounceCart();
    return;
  }
  const from = center(source);
  const to = center(target);
  const size = Math.min(110, Math.max(56, from.w * 0.45));
  const ghost = document.createElement('div');
  Object.assign(ghost.style, {
    position: 'absolute',
    left: `${from.x - size / 2}px`,
    top: `${from.y - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: '9999px',
    backgroundImage: imageSrc ? `url("${imageSrc.replace(/"/g, '%22')}")` : 'linear-gradient(135deg,#7c3aed,#4f46e5)',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    boxShadow: '0 12px 30px rgba(124,58,237,.45), 0 0 0 4px rgba(255,255,255,.9)',
  });
  layer().appendChild(ghost);

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const tl = gsap.timeline({
    onComplete: () => {
      ghost.remove();
      bounceCart();
      sparkleAt(to.x, to.y, ['#a78bfa', '#facc15', '#34d399']);
    },
  });
  tl.fromTo(ghost, { scale: 0.4, opacity: 0 }, { scale: 1.15, opacity: 1, duration: 0.18, ease: 'back.out(3)' })
    // Horizontal and vertical move use different eases: that makes the path an arc.
    .to(ghost, { x: dx, duration: 0.75, ease: 'power1.inOut' }, '>')
    .to(ghost, { y: dy, duration: 0.75, ease: 'back.in(1.4)' }, '<')
    .to(ghost, { scale: 0.18, rotate: 540, duration: 0.75, ease: 'power2.in' }, '<')
    .to(ghost, { opacity: 0, duration: 0.12 }, '-=0.12');
}

/** "+1" (or any text) floats up from an element and fades away. */
export function floatText(source: Element | null, text: string, color = '#7c3aed') {
  if (prefersReducedMotion() || !source) return;
  const { x, y } = center(source);
  const el = document.createElement('div');
  el.textContent = text;
  Object.assign(el.style, {
    position: 'absolute',
    left: `${x}px`,
    top: `${y}px`,
    transform: 'translate(-50%,-50%)',
    font: '800 1.25rem var(--font-poppins), sans-serif',
    color,
    textShadow: '0 2px 10px rgba(0,0,0,.25)',
  });
  layer().appendChild(el);
  gsap.fromTo(
    el,
    { y: 0, scale: 0.6, opacity: 0 },
    {
      keyframes: [
        { y: -30, scale: 1.25, opacity: 1, duration: 0.25, ease: 'back.out(3)' },
        { y: -80, scale: 1, opacity: 0, duration: 0.6, ease: 'power1.in' },
      ],
      onComplete: () => el.remove(),
    },
  );
}

/** Particle burst (emoji or dots) from an element: used for favourites. */
export function burst(source: Element | null, emoji = '❤️', count = 12) {
  if (prefersReducedMotion() || !source) return;
  const { x, y } = center(source);
  const host = layer();
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.textContent = emoji;
    Object.assign(p.style, { position: 'absolute', left: `${x}px`, top: `${y}px`, fontSize: `${12 + Math.random() * 14}px`, lineHeight: '1' });
    host.appendChild(p);
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const dist = 40 + Math.random() * 50;
    gsap.fromTo(
      p,
      { x: -8, y: -8, scale: 0.2, opacity: 1 },
      {
        x: Math.cos(angle) * dist - 8,
        y: Math.sin(angle) * dist - 8 - 20,
        scale: 1,
        rotate: (Math.random() - 0.5) * 120,
        opacity: 0,
        duration: 0.8 + Math.random() * 0.4,
        ease: 'power3.out',
        onComplete: () => p.remove(),
      },
    );
  }
}

function sparkleAt(x: number, y: number, colors: string[]) {
  const host = layer();
  for (let i = 0; i < 10; i++) {
    const p = document.createElement('span');
    Object.assign(p.style, {
      position: 'absolute',
      left: `${x}px`,
      top: `${y}px`,
      width: '6px',
      height: '6px',
      borderRadius: '9999px',
      background: colors[i % colors.length],
    });
    host.appendChild(p);
    const angle = (Math.PI * 2 * i) / 10;
    gsap.to(p, {
      x: Math.cos(angle) * 34,
      y: Math.sin(angle) * 34,
      opacity: 0,
      scale: 0.3,
      duration: 0.55,
      ease: 'power2.out',
      onComplete: () => p.remove(),
    });
  }
}

/** Full-screen confetti, drawn on a canvas (no extra library). */
export function confetti({ particles = 160, duration = 2600 }: { particles?: number; duration?: number } = {}) {
  playSound('success');
  if (prefersReducedMotion()) return;
  const canvas = document.createElement('canvas');
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * ratio;
  canvas.height = window.innerHeight * ratio;
  Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' });
  layer().appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas.remove();
  ctx.scale(ratio, ratio);
  const colors = ['#7c3aed', '#4f46e5', '#f59e0b', '#10b981', '#ec4899', '#38bdf8', '#facc15'];
  const W = window.innerWidth;
  const H = window.innerHeight;
  const bits = Array.from({ length: particles }, (_, i) => {
    const fromLeft = i % 2 === 0;
    return {
      x: fromLeft ? 0 : W,
      y: H * 0.75,
      vx: (fromLeft ? 1 : -1) * (6 + Math.random() * 9),
      vy: -(11 + Math.random() * 11),
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 10,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.35,
      color: colors[i % colors.length],
    };
  });
  const start = performance.now();
  const frame = (now: number) => {
    const t = now - start;
    ctx.clearRect(0, 0, W, H);
    for (const b of bits) {
      b.vy += 0.32;
      b.vx *= 0.985;
      b.x += b.vx;
      b.y += b.vy;
      b.r += b.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t / duration);
      ctx.translate(b.x, b.y);
      ctx.rotate(b.r);
      ctx.fillStyle = b.color;
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * Math.abs(Math.cos(b.r * 2)));
      ctx.restore();
    }
    if (t < duration) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}
