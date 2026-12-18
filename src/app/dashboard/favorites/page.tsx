'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { MenuItemCard } from '@/features/menu/MenuItemCard';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { fetchJson } from '@/lib/errors';
import { useFavoritesStore } from '@/stores/favorites-store';
import { Heart } from 'lucide-react';
import type { MenuItem } from '@/types';

export default function FavoritesPage() {
  const router = useRouter();
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const favIds = useFavoritesStore((s) => s.ids);
  const loadFavs = useFavoritesStore((s) => s.load);

  const load = useCallback(() => {
    Promise.all([fetchJson<{ items?: MenuItem[] }>('/api/menu'), loadFavs()])
      .then(([menuData]) => setMenu(menuData.items ?? []))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [loadFavs]);
  const retry = () => {
    setLoading(true);
    setError(null);
    load();
  };

  useEffect(() => {
    load();
  }, [load]);

  // Fix: the API returns `favoriteIds`; the page used to read a field that does not exist,
  // so favourites never appeared. Unfavouriting a dish now removes it from this list at once.
  const items = menu.filter((i) => favIds.includes(i.id));

  return (
    <DashboardLayout role="customer">
      <PageHeader title="Favourite dishes" description="Dishes you saved with the heart button, for quick ordering." />
      {loading ? (
        <LoadingState variant="cards" count={3} label="Loading favourites" />
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No favourites yet"
          description="On the menu, tap the heart on any dish to save it here."
          actionLabel="Go to the menu"
          onAction={() => router.push('/dashboard')}
        />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-5">
          {items.map((item, i) => (
            <MenuItemCard key={item.id} item={item} index={i} />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
