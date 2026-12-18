'use client';

import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { friendlyError } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { PrintReceiptButton } from '@/features/orders/PrintReceiptButton';
import { OrderTimeline } from '@/features/orders/OrderTimeline';
import { formatPrice } from '@/lib/config';
import type { Order, OrderItemAdjustment } from '@/types';
import { useAuth } from '@/contexts/auth-context';
export default function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useAuth();
  const canAdjust = user != null && user.role !== 'superadmin';
  const [order, setOrder] = useState<Order | null>(null);
  const [missing, setMissing] = useState(false);
  const [note, setNote] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(() => {
    fetch(`/api/orders/${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.order) setMissing(true);
        setOrder(d.order ?? null);
      })
      .catch(() => setMissing(true));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const adjust = async (itemId: string, adjustment: OrderItemAdjustment) => {
    setBusyId(itemId);
    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'adjust-item', itemId, adjustment, note }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Could not update item');
      setOrder(data.order);
      toast.success(
        adjustment === 'returned'
          ? 'Item marked as returned'
          : adjustment === 'comped'
            ? 'Item is now free'
            : 'Item charge restored',
      );
    } catch (error) {
      toast.error(friendlyError(error, 'Could not update item'));
    } finally {
      setBusyId('');
    }
  };

  if (!order) {
    return (
      <DashboardLayout role="admin">
        <PageHeader title="Order" description={missing ? 'This order could not be found, or the server could not be reached. Go back to All Orders and try again.' : 'Loading order…'} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="admin">
      <PageHeader title={order.orderNumber} description={`${order.customerName} · ${order.customerPhone}`}>
        <PrintReceiptButton order={order} />
      </PageHeader>

      <Link href="/admin/orders" className="mb-6 inline-flex items-center text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="mr-1 h-4 w-4" /> All orders
      </Link>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/60 bg-card/60">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Order</CardTitle>
            <StatusBadge status={order.status} />
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p><span className="text-muted-foreground">Type:</span> {order.type}</p>
            {order.tableNumber && <p><span className="text-muted-foreground">Table:</span> {order.tableNumber}</p>}
            <p><span className="text-muted-foreground">Payment:</span> {order.paymentMethod} · {order.paymentStatus}</p>
            <p><span className="text-muted-foreground">Email:</span> {order.customerEmail}</p>
            {order.deliveryAddress && (
              <p>
                <span className="text-muted-foreground">Address:</span>{' '}
                {order.deliveryAddress.label}: {order.deliveryAddress.line1}, {order.deliveryAddress.city}
              </p>
            )}
            <p>
              <span className="text-muted-foreground">Order note:</span>{' '}
              {order.notes?.trim() ? order.notes : 'None'}
            </p>
            <Separator />
            <OrderTimeline timeline={order.timeline} currentStatus={order.status} type={order.type} />
            {order.timeline.some((event) => event.note) && (
              <div className="space-y-1">
                <p className="font-medium">Comments</p>
                {order.timeline.filter((event) => event.note).map((event, index) => (
                  <p key={`${event.timestamp}-${index}`} className="text-muted-foreground">
                    {new Date(event.timestamp).toLocaleString()} — {event.note}
                  </p>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card/60">
          <CardHeader>
            <CardTitle>Items</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {canAdjust && (
            <div>
              <label className="text-sm font-medium">Reason for return or free item</label>
              <Input
                className="mt-1"
                placeholder="Customer said the dish was not good"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            )}
            {order.items.map((item) => (
              <div key={item.id} className="rounded-xl border border-border/60 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">
                      {item.quantity}x {item.name}
                      {item.sizeName ? ` (${item.sizeName})` : ''}
                    </p>
                    {item.notes && <p className="text-sm text-muted-foreground">Note: {item.notes}</p>}
                    {item.adjustment === 'returned' && (
                      <p className="text-sm text-amber-700 dark:text-amber-300">Returned{item.adjustmentNote ? ` — ${item.adjustmentNote}` : ''}</p>
                    )}
                    {item.adjustment === 'comped' && (
                      <p className="text-sm text-emerald-700 dark:text-emerald-300">Free for the customer{item.adjustmentNote ? ` — ${item.adjustmentNote}` : ''}</p>
                    )}
                  </div>
                  <div className="text-right">
                    {item.adjustment && item.adjustment !== 'none' && (
                      <p className="text-xs text-muted-foreground line-through">
                        {formatPrice(item.originalSubtotal ?? item.unitPrice * item.quantity)}
                      </p>
                    )}
                    <p className="font-medium">{formatPrice(item.subtotal)}</p>
                  </div>
                </div>
                {canAdjust && <div className="mt-3 flex flex-wrap gap-2">
                  {item.adjustment !== 'returned' && (
                    <Button size="sm" variant="outline" disabled={busyId === item.id} onClick={() => adjust(item.id, 'returned')}>
                      Return item
                    </Button>
                  )}
                  {item.adjustment !== 'comped' && (
                    <Button size="sm" variant="outline" disabled={busyId === item.id} onClick={() => adjust(item.id, 'comped')}>
                      Make free
                    </Button>
                  )}
                  {item.adjustment && item.adjustment !== 'none' && (
                    <Button size="sm" variant="ghost" disabled={busyId === item.id} onClick={() => adjust(item.id, 'none')}>
                      Charge again
                    </Button>
                  )}
                </div>}
              </div>
            ))}
            <Separator />
            <div className="space-y-1 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
              <div className="flex justify-between"><span>Tax</span><span>{formatPrice(order.tax)}</span></div>
              <div className="flex justify-between"><span>Delivery</span><span>{formatPrice(order.deliveryFee)}</span></div>
              <div className="flex justify-between"><span>Discount</span><span>-{formatPrice(order.discount)}</span></div>
              <div className="flex justify-between text-base font-bold"><span>Total</span><span>{formatPrice(order.total)}</span></div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
