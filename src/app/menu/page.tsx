'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import MarketingNavbar from '@/components/layout/MarketingNavbar';
import MarketingFooter from '@/components/layout/MarketingFooter';
import { MenuBrowser } from '@/features/menu/MenuBrowser';

function MenuContent() {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') ?? '';
  return (
    <MenuBrowser
      // A new voice/URL search remounts the browser with that search filled in.
      key={q}
      initialSearch={q}
      initialRestaurantId={searchParams.get('restaurant') ?? ''}
      initialCategoryId={searchParams.get('category') ?? ''}
    />
  );
}

export default function MenuPage() {
  return (
    <>
      <MarketingNavbar />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[90rem] px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 data-reveal="blur" className="text-4xl font-bold tracking-tight"><span className="text-gradient-animate">Menu</span></h1>
          <p className="mt-2 text-lg text-muted-foreground">
            Search for a dish, or pick one restaurant to see only its food.
          </p>
        </div>
        <Suspense fallback={<p role="status" className="py-20 text-center">Loading menu…</p>}>
          <MenuContent />
        </Suspense>
      </main>
      <MarketingFooter />
    </>
  );
}
