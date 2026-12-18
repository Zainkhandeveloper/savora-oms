'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Search, SearchX, X } from 'lucide-react';
import { MenuItemCard } from '@/features/menu/MenuItemCard';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { fetchJson } from '@/lib/errors';
import { cn } from '@/lib/utils';
import type { MenuCategory, MenuItem, Restaurant } from '@/types';

export function MenuBrowser({
  initialRestaurantId = '',
  initialCategoryId = '',
  initialSearch = '',
}: {
  initialRestaurantId?: string;
  /** Category links on the home page now actually open that category (was ignored before). */
  initialCategoryId?: string;
  /** Pre-filled search, e.g. from the voice command "search biryani" (/menu?q=biryani). */
  initialSearch?: string;
}) {
  const appliedCategory = useRef(false);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantId, setRestaurantId] = useState(initialRestaurantId);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [search, setSearch] = useState(initialSearch);
  // HCI (efficiency): wait until the user pauses typing before searching
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch.trim());
  const [reloadKey, setReloadKey] = useState(0);
  // The screen is "loading" until the answer for the CURRENT search/filter has arrived.
  const requestKey = `${debouncedSearch}|${restaurantId}|${reloadKey}`;
  const [result, setResult] = useState<{ key: string; error: string | null } | null>(null);
  const loading = result?.key !== requestKey;
  const error = loading ? null : result?.error ?? null;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    fetchJson<{ restaurants?: Restaurant[] }>('/api/restaurants')
      .then((data) => setRestaurants(data.restaurants ?? []))
      .catch(() => setRestaurants([]));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (restaurantId) params.set('restaurantId', restaurantId);
    if (debouncedSearch) params.set('search', debouncedSearch);

    let cancelled = false;
    const key = `${debouncedSearch}|${restaurantId}|${reloadKey}`;
    fetchJson<{ categories?: MenuCategory[]; items?: MenuItem[] }>(`/api/menu?${params}`)
      .then((data) => {
        if (cancelled) return;
        setCategories(data.categories ?? []);
        setItems(data.items ?? []);
        setResult({ key, error: null });
        if (initialCategoryId && !appliedCategory.current) {
          appliedCategory.current = true;
          const cat = (data.categories ?? []).find((c) => c.id === initialCategoryId);
          if (cat?.name) setSelectedCategory(cat.name.trim().toLowerCase());
        }
      })
      .catch((err: Error) => {
        // HCI (error recovery): a server problem is no longer shown as "No dishes found"
        if (!cancelled) setResult({ key, error: err.message });
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, restaurantId, reloadKey, initialCategoryId]);

  const retry = useCallback(() => setReloadKey((k) => k + 1), []);
  const clearFilters = () => {
    setSearch('');
    setRestaurantId('');
    setSelectedCategory('');
  };
  const hasFilters = !!search || !!restaurantId || !!selectedCategory;

  const categoryById = new Map(categories.map((cat) => [cat.id, cat]));
  const groups = new Map<
    string,
    { key: string; name: string; description?: string; sortOrder: number; items: MenuItem[] }
  >();
  for (const item of items) {
    const category = categoryById.get(item.categoryId);
    const name = category?.name?.trim() || 'Other';
    const key = name.toLowerCase();
    const existing = groups.get(key);
    if (!existing) {
      groups.set(key, {
        key,
        name,
        description: category?.description,
        sortOrder: category?.sortOrder ?? 999,
        items: [item],
      });
      continue;
    }
    existing.items.push(item);
    existing.sortOrder = Math.min(existing.sortOrder, category?.sortOrder ?? 999);
    if (existing.description && category?.description && existing.description !== category.description) {
      existing.description = undefined;
    }
  }
  const sections = [...groups.values()].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  );
  const visibleSections = selectedCategory
    ? sections.filter((section) => section.key === selectedCategory)
    : sections;

  const visibleCount = visibleSections.reduce((n, sec) => n + sec.items.length, 0);

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1.5">
          {/* HCI: visible label instead of placeholder-only (recognition over recall) */}
          <Label htmlFor="menu-search">Search the menu</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="menu-search"
              type="search"
              placeholder="e.g. biryani, karahi, naan"
              className="pl-10 pr-11"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoComplete="off"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-r-lg text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        <div className="space-y-1.5 sm:w-64">
          <Label htmlFor="menu-restaurant">Restaurant</Label>
          <select
            id="menu-restaurant"
            className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            value={restaurantId}
            onChange={(e) => {
              setRestaurantId(e.target.value);
              setSelectedCategory('');
            }}
          >
            <option value="">All restaurants</option>
            {restaurants.map((restaurant) => (
              <option key={restaurant.id} value={restaurant.id}>
                {restaurant.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* HCI: category filters are real buttons (keyboard accessible) with a check mark
          on the selected one, so selection is not shown by colour alone */}
      {sections.length > 0 && (
        <div role="group" aria-label="Filter by category" className="mb-6 flex flex-wrap gap-2">
          {[{ key: '', name: 'All' }, ...sections].map((section) => {
            const selected = selectedCategory === section.key;
            return (
              <button
                key={section.key || 'all'}
                type="button"
                aria-pressed={selected}
                onClick={() => setSelectedCategory(section.key)}
                className={cn(
                  'inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-[0.9375rem] font-medium transition-colors',
                  selected
                    ? 'border-violet-700 bg-violet-700 text-white'
                    : 'border-border bg-background hover:bg-muted',
                )}
              >
                {selected && <Check className="h-4 w-4" aria-hidden="true" />}
                {section.name}
              </button>
            );
          })}
        </div>
      )}

      {/* HCI (visibility of system status): result count is announced to screen readers */}
      <p className="mb-6 text-sm text-muted-foreground" aria-live="polite">
        {!loading && !error && (items.length > 0 ? `Showing ${visibleCount} dish${visibleCount === 1 ? '' : 'es'}` : '')}
      </p>

      {loading ? (
        <LoadingState variant="cards" count={8} label="Loading menu" />
      ) : error ? (
        <ErrorState title="We couldn’t load the menu" message={error} onRetry={retry} />
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed py-16 text-center">
          <SearchX className="mb-3 h-10 w-10 text-muted-foreground" aria-hidden="true" />
          <h2 className="text-lg font-semibold">No dishes match your search</h2>
          <p className="mt-1 text-muted-foreground">Try a different word, or show the full menu.</p>
          {hasFilters && (
            <Button variant="outline" className="mt-5" onClick={clearFilters}>
              Clear search and filters
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-12">
          {visibleSections.map((section) => (
            <section key={section.key} aria-labelledby={`cat-${section.key}`}>
              <div className="mb-4">
                <h2 id={`cat-${section.key}`} className="text-2xl font-bold">{section.name}</h2>
                {section.description && (
                  <p className="text-sm text-muted-foreground">{section.description}</p>
                )}
              </div>
              <div data-reveal-stagger="up" className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-5">
                {section.items.map((item, i) => (
                  <MenuItemCard key={item.id} item={item} index={i} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
