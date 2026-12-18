'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ChevronRight, ClipboardList } from 'lucide-react';
import { formatPrice } from '@/lib/config';
import { fetchJson } from '@/lib/errors';
import type { Order } from '@/types';

export default function CustomerOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchJson<{ orders?: Order[] }>('/api/orders')
      .then((data) => setOrders(data.orders ?? []))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);
  // retry is a user action, so it may reset the screen state directly
  const retry = () => {
    setLoading(true);
    setError(null);
    load();
  };

  useEffect(() => {
    load();
  }, [load]);

  return (
    <DashboardLayout role="customer">
      <PageHeader title="My Orders" description="Every order you have placed. Select one to see its progress." />

      {loading ? (
        <LoadingState label="Loading your orders" />
      ) : error ? (
        <ErrorState title="We couldn’t load your orders" message={error} onRetry={retry} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No orders yet"
          description="When you place an order it will appear here, so you can track it."
          actionLabel="Go to the menu"
          onAction={() => router.push('/dashboard')}
        />
      ) : (
        <ul className="space-y-3">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/orders/${order.id}`}
                className="flex items-center justify-between gap-4 rounded-2xl border border-border/60 bg-card p-5 transition-all hover:border-violet-400 hover:shadow-lg"
              >
                <div className="min-w-0">
                  <p className="font-semibold">Order {order.orderNumber}</p>
                  <p className="text-sm capitalize text-muted-foreground">
                    {order.type.replace('-', ' ')} · {new Date(order.createdAt).toLocaleString()}
                  </p>
                  <div className="mt-2">
                    <StatusBadge status={order.status} />
                  </div>
                </div>
                <div className="flex items-center gap-3 text-right">
                  <div>
                    <p className="font-bold">{formatPrice(order.total)}</p>
                    <p className="text-sm text-muted-foreground">
                      {order.paymentStatus === 'paid' ? 'Paid' : order.paymentStatus === 'pending' ? 'Not paid yet' : order.paymentStatus}
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashboardLayout>
  );
}
