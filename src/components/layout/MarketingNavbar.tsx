'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChefHat, ShoppingBag, Menu, X, User, LogOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { useHydrated } from '@/hooks/use-hydrated';
import { useAuth } from '@/contexts/auth-context';
import { useCartStore } from '@/stores/cart-store';
import { siteConfig } from '@/lib/config';
import { cn } from '@/lib/utils';

const navLinks = [
  { href: '/', label: 'Home' },
  { href: '/restaurants', label: 'Restaurants' },
  { href: '/menu', label: 'Menu' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

export default function MarketingNavbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const ready = useHydrated();
  const { user, logout } = useAuth();
  const itemCount = useCartStore((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));

  // HCI (user control & freedom): Esc closes the mobile menu
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMobileOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const count = ready ? itemCount : 0;
  const isActive = (href: string) => pathname === href;
  // HCI (perceptible information): the cart's name includes the item count
  const cartLabel = count > 0 ? `Cart, ${count} item${count === 1 ? '' : 's'}` : 'Cart, empty';

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 rounded-lg" aria-label={`${siteConfig.name} home`}>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 shadow-lg">
            <ChefHat className="h-5 w-5 text-white" aria-hidden="true" />
          </div>
          <span className="text-xl font-bold tracking-tight">{siteConfig.name}</span>
        </Link>

        <nav aria-label="Main" className="hidden flex-wrap items-center gap-1 lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? 'page' : undefined}
              className={cn(
                'relative flex h-11 items-center rounded-lg px-4 text-[0.9375rem] font-medium transition-colors',
                isActive(link.href)
                  ? // HCI: current page shown by colour AND an underline bar (not colour alone)
                    'bg-violet-50 text-violet-800 after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:rounded-full after:bg-violet-700 dark:bg-violet-950 dark:text-violet-200'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          {count > 0 && pathname !== '/checkout' && (
            <Button size="sm" className="hidden bg-gradient-to-r from-violet-600 to-indigo-600 sm:inline-flex" asChild>
              <Link href="/checkout">Checkout</Link>
            </Button>
          )}
          <Button variant="ghost" size="icon" className="relative" asChild>
            <Link href="/cart" data-cart-target aria-label={cartLabel} aria-current={isActive('/cart') ? 'page' : undefined}>
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              {count > 0 && (
                <span
                  key={count}
                  aria-hidden="true"
                  className="animate-in zoom-in-50 spin-in-12 duration-300 absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-700 px-1 text-xs font-bold text-white"
                >
                  {count}
                </span>
              )}
            </Link>
          </Button>

          {user ? (
            <div className="hidden flex-wrap items-center gap-2 sm:flex">
              <Button variant="outline" size="sm" asChild>
                <Link href="/dashboard">
                  <User className="h-4 w-4" aria-hidden="true" />
                  My account
                </Link>
              </Button>
              <Button variant="ghost" size="sm" onClick={() => logout()}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </Button>
            </div>
          ) : (
            <div className="hidden flex-wrap items-center gap-2 sm:flex">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Sign in</Link>
              </Button>
              <Button size="sm" className="bg-gradient-to-r from-violet-600 to-indigo-600" asChild>
                <Link href="/signup">Create account</Link>
              </Button>
            </div>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="animate-in fade-in slide-in-from-top-2 border-t border-border/50 bg-background/95 px-4 py-4 backdrop-blur-xl duration-200 lg:hidden"
        >
          {count > 0 && pathname !== '/checkout' && (
            <Button className="mb-2 w-full bg-gradient-to-r from-violet-600 to-indigo-600" asChild>
              <Link href="/checkout" onClick={() => setMobileOpen(false)}>
                Checkout ({count} item{count === 1 ? '' : 's'})
              </Link>
            </Button>
          )}
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? 'page' : undefined}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'block rounded-lg border-l-4 px-4 py-3 text-base font-medium hover:bg-muted',
                isActive(link.href) ? 'border-violet-700 bg-violet-50 text-violet-800 dark:bg-violet-950 dark:text-violet-200' : 'border-transparent',
              )}
            >
              {link.label}
            </Link>
          ))}
          {user ? (
            <div className="mt-3 flex gap-2">
              <Button variant="outline" className="flex-1" asChild>
                <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
                  My account
                </Link>
              </Button>
              <Button variant="ghost" className="flex-1" onClick={() => logout()}>
                Sign out
              </Button>
            </div>
          ) : (
            <div className="mt-3 flex gap-2">
              <Button variant="outline" className="flex-1" asChild>
                <Link href="/login" onClick={() => setMobileOpen(false)}>
                  Sign in
                </Link>
              </Button>
              <Button className="flex-1 bg-gradient-to-r from-violet-600 to-indigo-600" asChild>
                <Link href="/signup" onClick={() => setMobileOpen(false)}>
                  Create account
                </Link>
              </Button>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
