'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import MarketingNavbar from '@/components/layout/MarketingNavbar';
import MarketingFooter from '@/components/layout/MarketingFooter';
import type { Restaurant } from '@/types';

export default function RestaurantsPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/restaurants')
      .then((r) => r.json())
      .then((data) => {
        setRestaurants(data.restaurants ?? []);
        if (data.error && !(data.restaurants ?? []).length) setError(data.error);
      });
  }, []);

  return (
    <>
      <MarketingNavbar />
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-bold tracking-tight">Restaurants</h1>
        <p className="mt-2 mb-8 text-lg text-muted-foreground">
          Pick a restaurant and order for dine-in, takeaway, or delivery.
        </p>
        {error && <p className="mb-6 text-sm text-destructive">{error}</p>}
        {restaurants.length === 0 && !error ? (
          <p className="text-muted-foreground">No restaurants are open yet.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {restaurants.map((restaurant) => (
              <Link
                key={restaurant.id}
                href={`/menu?restaurant=${restaurant.id}`}
                className="rounded-2xl border border-border/60 bg-card p-5 transition hover:border-violet-500"
              >
                <h2 className="text-xl font-bold">{restaurant.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {[restaurant.cuisine, restaurant.city].filter(Boolean).join(' · ') || restaurant.address}
                </p>
                {restaurant.description && (
                  <p className="mt-3 line-clamp-3 text-sm">{restaurant.description}</p>
                )}
              </Link>
            ))}
          </div>
        )}
      </main>
      <MarketingFooter />
    </>
  );
}
