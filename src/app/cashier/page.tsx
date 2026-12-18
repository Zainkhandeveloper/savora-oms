'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Banknote, CheckCircle2, Wallet } from 'lucide-react';
import { useConfirm } from '@/components/shared/ConfirmDialog';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { EmptyState } from '@/components/shared/EmptyState';
import { fetchJson, friendlyError } from '@/lib/errors';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPrice } from '@/lib/config';
import type { Order } from '@/types';

function isCounterPayment(order: Order) {
  return order.paymentMethod === 'cash' || order.paymentMethod === 'cod';
}

export default function CashierPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const confirm = useConfirm();

  const load = useCallback(() => {
    fetchJson<{ orders?: Order[] }>('/api/orders')
      .then((data) => {
        setOrders((data.orders ?? []).filter(isCounterPayment));
        setError(null);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, [load]);

  const markPaid = async (order: Order) => {
    // HCI (error prevention, dialog yields closure): money actions are confirmed with the exact amount
    const ok = await confirm({
      title: `Received ${formatPrice(order.total)} for order ${order.orderNumber}?`,
      description: `Only confirm once you have the cash from ${order.customerName}. The customer will see the order as paid.`,
      confirmLabel: 'Yes, payment received',
      cancelLabel: 'Not yet',
      destructive: false,
    });
    if (!ok) return;
    setBusyId(order.id);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentStatus: 'paid' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Could not confirm the payment');
      toast.success(`Order ${order.orderNumber}: ${formatPrice(order.total)} received`);
      load();
    } catch (err) {
      toast.error(friendlyError(err, 'Could not confirm the payment'));
    } finally {
      setBusyId(null);
    }
  };

  const pending = orders.filter((order) => order.paymentStatus === 'pending' && order.status !== 'cancelled');
  const paid = orders.filter((order) => order.paymentStatus === 'paid');

  return (
    <DashboardLayout role="cashier">
      <PageHeader
        title="Counter payments"
        description="Confirm cash and cash-on-delivery once the money is received. The waiter still marks the meal delivered."
      />
      {loading && <LoadingState variant="cards" count={3} label="Loading payments" />}
      {error && <ErrorState message={`${error} The list may be out of date.`} onRetry={load} className="mb-6" />}

      <h2 className="mb-3 text-lg font-semibold">Waiting for payment ({pending.length})</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {pending.map((order) => (
          <Card key={order.id} className="border-border/60 bg-card">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-lg"><h3>Order {order.orderNumber}</h3></CardTitle>
                <Badge variant="secondary" className="capitalize">{order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Cash'}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {order.customerName} · <span className="capitalize">{order.type}</span>
                {order.tableNumber ? ` · Table ${order.tableNumber}` : ''}
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span>{item.quantity}x {item.name}</span>
                  <span>{formatPrice(item.subtotal)}</span>
                </div>
              ))}
              <div className="flex items-baseline justify-between border-t pt-3">
                <span className="font-medium">To collect</span>
                <span className="text-2xl font-bold">{formatPrice(order.total)}</span>
              </div>
              <Button
                size="lg"
                className="w-full bg-gradient-to-r from-violet-600 to-indigo-600"
                disabled={busyId === order.id}
                onClick={() => markPaid(order)}
              >
                <Banknote className="h-5 w-5" aria-hidden="true" />
                {busyId === order.id ? 'Saving…' : 'Mark as paid'}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
      {!loading && !error && pending.length === 0 && (
        <EmptyState icon={Wallet} title="No payments waiting" description="New cash orders appear here automatically." />
      )}

      <h2 className="mb-3 mt-10 text-lg font-semibold">Received</h2>
      <div className="space-y-2">
        {paid.slice(0, 12).map((order) => (
          <div key={order.id} className="flex items-center justify-between rounded-xl border border-border/60 bg-card/60 p-4">
            <div>
              <p className="font-medium">{order.orderNumber}</p>
              <p className="text-sm text-muted-foreground">{order.customerName} · {order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Cash'}</p>
            </div>
            <div className="text-right">
              <Badge className="bg-emerald-700 text-white"><CheckCircle2 aria-hidden="true" />Paid</Badge>
              <p className="mt-1 font-bold">{formatPrice(order.total)}</p>
            </div>
          </div>
        ))}
        {paid.length === 0 && (
          <p className="text-sm text-muted-foreground">Confirmed cash payments show up here.</p>
        )}
      </div>
    </DashboardLayout>
  );
}
