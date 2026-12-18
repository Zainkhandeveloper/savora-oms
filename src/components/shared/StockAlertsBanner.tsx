'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import type { Ingredient } from '@/types';

/** Top banner when any inventory item is at/below min stock */
export function StockAlertsBanner() {
  const [low, setLow] = useState<Ingredient[]>([]);

  useEffect(() => {
    fetch('/api/inventory')
      .then((r) => r.json())
      .then((d) => {
        const list = (d.ingredients ?? []) as Ingredient[];
        setLow(list.filter((i) => i.quantity <= i.minStock));
      })
      .catch(() => setLow([]));
  }, []);

  if (!low.length) return null;

  const out = low.filter((i) => i.quantity <= 0);
  const warn = low.filter((i) => i.quantity > 0);

  return (
    <div className="mb-6 rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <div className="flex-1">
          <p className="font-medium">Inventory warning</p>
          {out.length > 0 && (
            <p className="mt-1">
              Out of stock: {out.map((i) => i.name).join(', ')}
            </p>
          )}
          {warn.length > 0 && (
            <p className="mt-1">
              Low stock:{' '}
              {warn.map((i) => `${i.name} (${i.quantity} ${i.unit})`).join(', ')}
            </p>
          )}
          <Link href="/admin/inventory" className="mt-2 inline-block font-medium text-violet-700 underline dark:text-violet-300">
            Open inventory
          </Link>
        </div>
      </div>
    </div>
  );
}
