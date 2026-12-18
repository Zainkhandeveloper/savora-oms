import type { NextConfig } from 'next';

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

const nextConfig: NextConfig = {
  // Lets phones and other computers on the local network open the dev server.
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*'],
  // The combined radix-ui package is not in Next's default list: import only the parts used.
  experimental: {
    optimizePackageImports: ['radix-ui'],
  },
  images: {
    // Smallest formats first; optimised images are cached for 31 days (uploads have unique names).
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 2678400,
    // Next 16 only accepts listed qualities; RemoteImage uses 70.
    qualities: [70, 75],
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'images.pexels.com' },
      ...(supabaseHost
        ? [
            {
              protocol: 'https' as const,
              hostname: supabaseHost,
              pathname: '/storage/v1/object/public/**',
            },
          ]
        : [
            {
              protocol: 'https' as const,
              hostname: '*.supabase.co',
              pathname: '/storage/v1/object/public/**',
            },
          ]),
    ],
  },
};

export default nextConfig;
