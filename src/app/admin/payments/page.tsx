'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, CreditCard, Undo2, XCircle } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { EmptyState } from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/badge';
import { formatPrice } from '@/lib/config';
import { fetchJson } from '@/lib/errors';
import { cn } from '@/lib/utils';
import type { Order, PaymentStatus } from '@/types';

// HCI: each payment state has an icon + words, not only a badge colour
const paymentMeta: Record<PaymentStatus, { label: string; icon: typeof Clock; className: string }> = {
  paid: { label: 'Paid', icon: CheckCircle2, className: 'bg-emerald-700 text-white' },
  pending: { label: 'Not paid yet', icon: Clock, className: 'bg-amber-100 text-amber-950 dark:bg-amber-950/60 dark:text-amber-200' },
  failed: { label: 'Failed', icon: XCircle, className: 'bg-red-700 text-white' },
  refunded: { label: 'Refunded', icon: Undo2, className: 'bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-slate-100' },
};
const methodLabel = (m: string) => (m === 'cod' ? 'Cash on delivery' : m === 'card' ? 'Card' : m === 'cash' ? 'Cash' : m);

export default function AdminPaymentsPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchJson<{ orders?: Order[] }>('/api/orders')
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

  const paid = orders.filter((o) => o.paymentStatus === 'paid');
  const totalRevenue = paid.reduce((s, o) => s + o.total, 0);

  return (
    <DashboardLayout role="admin">
      <PageHeader title="Payments" description="Money received and orders still waiting for payment." />
      {loading ? (
        <LoadingState label="Loading payments" />
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : (
        <>
          <div className="mb-6 rounded-2xl border border-border/60 bg-gradient-to-r from-violet-600/10 to-indigo-600/10 p-6">
            <p className="text-sm text-muted-foreground">Total received</p>
            <p className="text-3xl font-bold">{formatPrice(totalRevenue)}</p>
            <p className="text-sm text-muted-foreground">
              {paid.length} paid of {orders.length} orders
            </p>
          </div>
          {orders.length === 0 ? (
            <EmptyState icon={CreditCard} title="No payments yet" description="Payments appear here as customers pay for orders." />
          ) : (
            <ul className="space-y-2">
              {orders.map((order) => {
                const meta = paymentMeta[order.paymentStatus] ?? paymentMeta.pending;
                const Icon = meta.icon;
                return (
                  <li key={order.id} className="flex items-center justify-between rounded-xl border border-border/60 bg-card/60 p-4">
                    <div>
                      <p className="font-medium">Order {order.orderNumber}</p>
                      <p className="text-sm text-muted-foreground">{methodLabel(order.paymentMethod)}</p>
                    </div>
                    <div className="text-right">
                      <Badge className={cn('gap-1.5 px-2.5 py-1 text-sm', meta.className)}>
                        <Icon aria-hidden="true" />
                        {meta.label}
                      </Badge>
                      <p className="mt-1 font-bold">{formatPrice(order.total)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
