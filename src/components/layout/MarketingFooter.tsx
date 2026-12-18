import Link from 'next/link';
import { ChefHat } from 'lucide-react';
import { siteConfig } from '@/lib/config';

export default function MarketingFooter() {
  return (
    <footer className="border-t border-border/50 bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600">
                <ChefHat className="h-5 w-5 text-white" aria-hidden="true" />
              </div>
              <span className="text-xl font-bold">{siteConfig.name}</span>
            </Link>
            <p className="mt-4 max-w-md text-sm text-muted-foreground">
              {siteConfig.description}
            </p>
          </div>
          <div>
            <h2 className="text-base font-semibold">Quick Links</h2>
            <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
              <li><Link href="/menu" className="inline-block py-1.5 underline-offset-4 hover:text-foreground hover:underline">Menu</Link></li>
              <li><Link href="/about" className="inline-block py-1.5 underline-offset-4 hover:text-foreground hover:underline">About Us</Link></li>
              <li><Link href="/contact" className="inline-block py-1.5 underline-offset-4 hover:text-foreground hover:underline">Contact</Link></li>
              <li><Link href="/login" className="inline-block py-1.5 underline-offset-4 hover:text-foreground hover:underline">Sign in</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="text-base font-semibold">Contact</h2>
            <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
              <li><a href={`tel:${siteConfig.phone.replace(/[^+\d]/g, '')}`} className="inline-block py-1.5 underline-offset-4 hover:text-foreground hover:underline">{siteConfig.phone}</a></li>
              <li><a href={`mailto:${siteConfig.email}`} className="inline-block py-1.5 underline-offset-4 hover:text-foreground hover:underline">{siteConfig.email}</a></li>
              <li className="py-1.5">{siteConfig.address}</li>
              <li className="py-1.5">{siteConfig.openingHours}</li>
            </ul>
          </div>
        </div>
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border/50 pt-8 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} {siteConfig.name}. All rights reserved.
          </p>
          <nav aria-label="Legal" className="flex gap-6 text-sm text-muted-foreground">
            <Link href="/privacy" className="inline-block py-1.5 underline-offset-4 hover:text-foreground hover:underline">Privacy</Link>
            <Link href="/terms" className="inline-block py-1.5 underline-offset-4 hover:text-foreground hover:underline">Terms</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
