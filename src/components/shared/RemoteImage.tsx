import Image from 'next/image';
import { cn } from '@/lib/utils';

const supabaseHost = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : null;
  } catch {
    return null;
  }
})();

/** Hosts allowed in next.config.ts `images.remotePatterns`, i.e. ones Next.js can optimise. */
function canOptimize(src: string) {
  if (!src.startsWith('https://')) return false;
  try {
    const { hostname, pathname } = new URL(src);
    if (hostname === 'images.unsplash.com' || hostname === 'images.pexels.com') return true;
    if (pathname.startsWith('/storage/v1/object/public/')) {
      return supabaseHost ? hostname === supabaseHost : hostname.endsWith('.supabase.co');
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Dish / category image.
 * Performance: images from Unsplash, Pexels and our Supabase storage go through the
 * Next.js image optimiser, which resizes them to the size actually shown and serves
 * WebP/AVIF (often 5-10x smaller than the original upload). Images pasted from any
 * other host can't be optimised, so they use a plain lazy-loaded <img>.
 */
export function RemoteImage({
  src,
  alt,
  className,
  fill,
  sizes = '(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw',
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  fill?: boolean;
  /** How wide the image is drawn, so the browser downloads a matching size. */
  sizes?: string;
  /** Load immediately (for images visible without scrolling). */
  priority?: boolean;
}) {
  if (!src) {
    return <div className={cn('bg-muted', fill && 'absolute inset-0', className)} role="img" aria-label={alt} />;
  }

  if (fill && canOptimize(src)) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        quality={70}
        priority={priority}
        className={cn('bg-muted', className)}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={cn('bg-muted', fill && 'absolute inset-0 h-full w-full', className)}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
    />
  );
}
