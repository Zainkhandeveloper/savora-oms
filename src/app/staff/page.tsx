'use client';

import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { PriorityBadge } from '@/components/shared/PriorityBadge';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { useConfirm } from '@/components/shared/ConfirmDialog';
import { fetchJson, friendlyError } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPrice } from '@/lib/config';
import { cn } from '@/lib/utils';
import type { Order, OrderStatus } from '@/types';
import { Clock, ChefHat, Check, X, HandPlatter } from 'lucide-react';
import { PrintReceiptButton } from '@/features/orders/PrintReceiptButton';

// HCI (match with the real world): buttons say what the waiter DOES, not the database status name
const actionMeta: Partial<Record<OrderStatus, { label: string; done: string; icon: typeof Check }>> = {
  confirmed: { label: 'Accept order', done: 'accepted and sent to the kitchen', icon: Check },
  cancelled: { label: 'Reject order', done: 'rejected', icon: X },
  completed: { label: 'Mark as served', done: 'marked as served', icon: HandPlatter },
};

function waiterActions(order: Order): OrderStatus[] {
  if (order.status === 'pending' && order.type !== 'delivery') return ['confirmed', 'cancelled'];
  if (order.status === 'ready') return ['completed'];
  return [];
}

export default function StaffDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const confirm = useConfirm();

  const load = useCallback(() => {
    fetchJson<{ orders?: Order[] }>('/api/orders?status=pending,confirmed,preparing,ready')
      .then((data) => {
        setError(null);
        setOrders(
          (data.orders ?? []).filter(
            (order: Order) =>
              (order.status === 'pending' && order.type !== 'delivery') || order.status === 'ready',
          ),
        );
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, [load]);

  const updateStatus = async (order: Order, status: OrderStatus) => {
    // HCI (error prevention): rejecting an order cannot be undone, so ask first
    if (
      status === 'cancelled' &&
      !(await confirm({
        title: `Reject order ${order.orderNumber}?`,
        description: 'The customer will see that the order was cancelled. This cannot be undone.',
        confirmLabel: 'Reject order',
        cancelLabel: 'Keep order',
      }))
    )
      return;
    setBusyId(order.id);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Could not update the order');
      toast.success(`Order ${order.orderNumber} ${actionMeta[status]?.done ?? 'updated'}`);
      load();
    } catch (err) {
      toast.error(friendlyError(err, 'Could not update the order'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout role="waiter">
      <PageHeader
        title="Active Orders"
        description="1. Accept new dine-in and takeaway orders.  2. When the kitchen marks food Ready, serve it and tap “Mark as served”. Cash is taken by the cashier."
      />
      {loading && <LoadingState variant="cards" count={3} label="Loading orders" />}
      {error && <ErrorState title="Orders could not be updated" message={`${error} The list below may be out of date.`} onRetry={load} className="mb-6" />}


      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {orders.map((order) => (
          <Card key={order.id} className={cn('border-border/60 bg-card', order.priority === 'high' && 'ring-2 ring-red-600')}>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-lg"><h2>Order {order.orderNumber}</h2></CardTitle>
                <StatusBadge status={order.status} />
              </div>
              <PriorityBadge priority={order.priority} />
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <span className="capitalize">{order.type.replace('-', ' ')}</span>
                {order.tableNumber && <span className="font-semibold text-foreground">Table {order.tableNumber}</span>}
                <span className="flex items-center gap-1"><Clock className="h-4 w-4" aria-hidden="true" />{new Date(order.createdAt).toLocaleTimeString()}</span>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span>{item.quantity}x {item.name}</span>
                  <span>{formatPrice(item.subtotal)}</span>
                </div>
              ))}
              <div className="flex justify-between border-t pt-2 font-bold">
                <span>Total</span>
                <span>{formatPrice(order.total)}</span>
              </div>
              <p className="text-sm capitalize text-muted-foreground">
                Payment: {order.paymentMethod} · {order.paymentStatus}
                {order.paymentStatus === 'pending' && (order.paymentMethod === 'cash' || order.paymentMethod === 'cod')
                  ? ' — cashier collects this'
                  : ''}
              </p>
              <PrintReceiptButton order={order} />
              <div className="flex flex-wrap gap-2 pt-2">
                {waiterActions(order).map((status) => {
                  const meta = actionMeta[status];
                  const Icon = meta?.icon ?? Check;
                  return (
                    <Button
                      key={status}
                      variant={status === 'cancelled' ? 'destructive' : 'default'}
                      disabled={busyId === order.id}
                      onClick={() => updateStatus(order, status)}
                      className={cn('flex-1', status !== 'cancelled' && 'bg-gradient-to-r from-violet-600 to-indigo-600')}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {meta?.label ?? status}
                    </Button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {!loading && !error && orders.length === 0 && (
        <div className="flex flex-col items-center py-20 text-center text-muted-foreground" role="status">
          <ChefHat className="mb-4 h-12 w-12" aria-hidden="true" />
          <p className="text-lg font-medium text-foreground">No orders need you right now</p>
          <p>New orders appear here automatically every few seconds.</p>
        </div>
      )}
    </DashboardLayout>
  );
}
