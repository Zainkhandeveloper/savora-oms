'use client';

import { create } from 'zustand';

/**
 * Favourite dishes for the signed-in customer.
 * HCI: the Favorites page told users to "heart items from the menu" but no heart
 * button existed. This store powers a visible heart toggle on every dish card.
 */
interface FavoritesState {
  ids: string[];
  loaded: boolean;
  load: () => Promise<void>;
  toggle: (menuItemId: string) => Promise<boolean>;
}

// Every dish card calls load() when it mounts. Sharing one in-flight request stops
// a 50-dish menu from sending 50 identical requests before the first one answers.
let inFlight: Promise<void> | null = null;

export const useFavoritesStore = create<FavoritesState>()((set, get) => ({
  ids: [],
  loaded: false,
  load: () => {
    if (get().loaded) return Promise.resolve();
    if (inFlight) return inFlight;
    inFlight = (async () => {
      try {
        const res = await fetch('/api/customer?action=favorites');
        if (!res.ok) return;
        const data = await res.json();
        set({ ids: data.favoriteIds ?? data.favoriteItemIds ?? [], loaded: true });
      } catch {
        /* not signed in or offline: hearts simply start empty */
      } finally {
        inFlight = null;
      }
    })();
    return inFlight;
  },
  toggle: async (menuItemId) => {
    const before = get().ids;
    const wasFav = before.includes(menuItemId);
    // optimistic update = immediate feedback
    set({ ids: wasFav ? before.filter((id) => id !== menuItemId) : [...before, menuItemId] });
    try {
      const res = await fetch('/api/customer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'favorite', menuItemId }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (Array.isArray(data.favoriteIds)) set({ ids: data.favoriteIds });
      return true;
    } catch {
      set({ ids: before }); // roll back so the screen never lies
      return false;
    }
  },
}));
