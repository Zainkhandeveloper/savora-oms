'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { EmptyState } from '@/components/shared/EmptyState';
import { formatPrice } from '@/lib/config';
import { fetchJson } from '@/lib/errors';
import { PrintReceiptButton } from '@/features/orders/PrintReceiptButton';
import type { Order } from '@/types';

export default function StaffCompletedPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchJson<{ orders?: Order[] }>('/api/orders?status=completed,delivered')
      .then((d) => setOrders(d.orders ?? []))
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
    <DashboardLayout role="waiter">
      <PageHeader title="Completed Orders" description="Orders that have been served or delivered. You can reprint a receipt here." />
      {loading ? (
        <LoadingState label="Loading completed orders" />
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : orders.length === 0 ? (
        <EmptyState icon={CheckCircle2} title="No completed orders yet" description="Orders you mark as served will be listed here." />
      ) : (
        <ul className="space-y-3">
          {orders.map((order) => (
            <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-card/60 p-4">
              <div>
                <p className="font-semibold">Order {order.orderNumber}</p>
                <p className="text-sm text-muted-foreground">{new Date(order.createdAt).toLocaleString()}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={order.status} />
                <p className="font-bold">{formatPrice(order.total)}</p>
                <PrintReceiptButton order={order} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </DashboardLayout>
  );
}
