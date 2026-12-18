'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItemSelection } from '@/types';

interface CartState {
  items: CartItemSelection[];
  couponCode: string | null;
  restaurantId: string | null;
  restaurantName: string | null;
  setRestaurant: (id: string, name: string) => void;
  addItem: (item: CartItemSelection) => void;
  removeItem: (menuItemId: string, sizeId?: string) => void;
  updateQuantity: (menuItemId: string, quantity: number, sizeId?: string) => void;
  updateNotes: (menuItemId: string, notes: string, sizeId?: string) => void;
  setCoupon: (code: string | null) => void;
  clearCart: () => void;
  itemCount: () => number;
}

function itemKey(item: CartItemSelection) {
  return `${item.menuItemId}-${item.sizeId ?? 'default'}`;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      couponCode: null,
      restaurantId: null,
      restaurantName: null,
      setRestaurant: (id, name) =>
        set((state) => {
          if (state.restaurantId && state.restaurantId !== id) {
            return { restaurantId: id, restaurantName: name, items: [], couponCode: null };
          }
          return { restaurantId: id, restaurantName: name };
        }),
      addItem: (item) =>
        set((state) => {
          const key = itemKey(item);
          const existing = state.items.find((i) => itemKey(i) === key);
          if (existing) {
            return {
              items: state.items.map((i) =>
                itemKey(i) === key ? { ...i, quantity: i.quantity + item.quantity } : i,
              ),
            };
          }
          return { items: [...state.items, item] };
        }),
      removeItem: (menuItemId, sizeId) =>
        set((state) => ({
          items: state.items.filter((i) => itemKey(i) !== `${menuItemId}-${sizeId ?? 'default'}`),
        })),
      updateQuantity: (menuItemId, quantity, sizeId) =>
        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter((i) => itemKey(i) !== `${menuItemId}-${sizeId ?? 'default'}`)
              : state.items.map((i) =>
                  itemKey(i) === `${menuItemId}-${sizeId ?? 'default'}` ? { ...i, quantity } : i,
                ),
        })),
      updateNotes: (menuItemId, notes, sizeId) =>
        set((state) => ({
          items: state.items.map((i) =>
            itemKey(i) === `${menuItemId}-${sizeId ?? 'default'}` ? { ...i, notes } : i,
          ),
        })),
      setCoupon: (couponCode) => set({ couponCode }),
      clearCart: () => set({ items: [], couponCode: null, restaurantId: null, restaurantName: null }),
      itemCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    { name: 'savora-cart' },
  ),
);
