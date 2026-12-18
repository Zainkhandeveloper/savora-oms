'use client';

import { use } from 'react';
import Link from 'next/link';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import MarketingNavbar from '@/components/layout/MarketingNavbar';
import MarketingFooter from '@/components/layout/MarketingFooter';
import { OrderTimeline, useOrderPollingState } from '@/features/orders/OrderTimeline';
import { StatusBadge, getStatusLabel } from '@/components/shared/StatusBadge';
import { ErrorState } from '@/components/shared/ErrorState';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatPrice } from '@/lib/config';
import { PrintReceiptButton } from '@/features/orders/PrintReceiptButton';
import { useCartStore } from '@/stores/cart-store';
import { toast } from 'sonner';

export default function OrderTrackingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { order, error, retry } = useOrderPollingState(id);
  const addItem = useCartStore((s) => s.addItem);

  const handleReorder = () => {
    if (!order) return;
    order.items.forEach((item) => {
      addItem({
        menuItemId: item.menuItemId,
        quantity: item.quantity,
        addonIds: [],
      });
    });
    toast.success(`${order.items.length} dish${order.items.length === 1 ? '' : 'es'} added to your cart`, {
      action: { label: 'View cart', onClick: () => (window.location.href = '/cart') },
    });
  };

  if (!order) {
    return (
      <>
        <MarketingNavbar />
        <main id="main-content" tabIndex={-1} className="mx-auto min-h-[50vh] max-w-3xl px-4 py-12">
          {error ? (
            <ErrorState title="Order not available" message={error} onRetry={retry} />
          ) : (
            <div className="flex flex-col items-center gap-3 py-16" role="status">
              <RefreshCw className="h-8 w-8 animate-spin text-violet-700 dark:text-violet-300" aria-hidden="true" />
              <p className="text-muted-foreground">Loading your order…</p>
            </div>
          )}
          <div className="mt-6 text-center">
            <Link href="/dashboard/orders" className="text-violet-700 underline dark:text-violet-300 underline-offset-4">Go to My Orders</Link>
          </div>
        </main>
        <MarketingFooter />
      </>
    );
  }

  return (
    <>
      <MarketingNavbar />
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <Link href="/dashboard/orders" className="mb-6 inline-flex min-h-11 items-center gap-1 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to my orders
        </Link>

        {/* HCI: status changes are announced to screen-reader users as they happen */}
        <p className="sr-only" aria-live="polite">Order status: {getStatusLabel(order.status)}</p>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold">Order {order.orderNumber}</h1>
            <p className="mt-1 text-muted-foreground">
              Placed {new Date(order.createdAt).toLocaleString()}
            </p>
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <StatusBadge status={order.status} />
            <PrintReceiptButton order={order} />
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <Card className="border-border/60 bg-card">
            <CardHeader><CardTitle><h2>Order progress</h2></CardTitle><p className="text-sm text-muted-foreground">This page updates by itself every few seconds.</p></CardHeader>
            <CardContent>
              <OrderTimeline timeline={order.timeline} currentStatus={order.status} type={order.type} />
            </CardContent>
          </Card>

          <Card className="border-border/60 bg-card">
            <CardHeader><CardTitle><h2>Order details</h2></CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="text-sm">
                <p><span className="text-muted-foreground">Type:</span> <span className="capitalize">{order.type.replace('-', ' ')}</span></p>
                {order.tableNumber && <p><span className="text-muted-foreground">Table:</span> {order.tableNumber}</p>}
                <p>
                  <span className="text-muted-foreground">Payment:</span>{' '}
                  <span className="capitalize">{order.paymentMethod === 'cod' ? 'cash on delivery' : order.paymentMethod}</span>
                  {' · '}
                  <span className="capitalize">{order.paymentStatus}</span>
                </p>
                {order.paymentStatus === 'pending' && (order.paymentMethod === 'cash' || order.paymentMethod === 'cod') && (
                  <p className="mt-1 text-amber-700 dark:text-amber-300">
                    Pay at the counter. The cashier confirms it here once the cash is received.
                  </p>
                )}
                {order.paymentStatus === 'paid' && (
                  <p className="mt-1 text-emerald-700 dark:text-emerald-300">Payment received.</p>
                )}
              </div>
              <Separator />
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span>{item.quantity}x {item.name}</span>
                  <span>{formatPrice(item.subtotal)}</span>
                </div>
              ))}
              <Separator />
              <div className="flex justify-between font-bold">
                <span>Total</span>
                <span>{formatPrice(order.total)}</span>
              </div>
              {order.status === 'completed' && (
                <Button onClick={handleReorder} variant="outline" className="w-full">
                  Order these dishes again
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      <MarketingFooter />
    </>
  );
}
