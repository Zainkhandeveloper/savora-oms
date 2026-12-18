'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { EmptyState } from '@/components/shared/EmptyState';
import { fetchJson, type Json } from '@/lib/errors';
import { ClipboardList, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PrintReceiptButton } from '@/features/orders/PrintReceiptButton';
import { formatPrice } from '@/lib/config';
import type { Order, Restaurant } from '@/types';
import { useAuth } from '@/contexts/auth-context';
import { toast } from 'sonner';

export default function AdminOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantFilter, setRestaurantFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // HCI (efficiency): quick search and status filter for long order lists
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const viewOnly = user?.role === 'superadmin';

  useEffect(() => {
    if (!viewOnly) return;
    fetchJson<Json>('/api/restaurants')
      .then((d) => setRestaurants(d.restaurants ?? []))
      .catch((err: Error) => toast.error(`Couldn’t load this list. ${err.message}`));
  }, [viewOnly]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (viewOnly && restaurantFilter) params.set('restaurantId', restaurantFilter);
    fetchJson<{ orders?: Order[] }>(`/api/orders?${params}`)
      .then((d) => setOrders(d.orders ?? []))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [viewOnly, restaurantFilter, reloadKey]);

  const q = query.trim().toLowerCase();
  const visible = orders.filter(
    (o) =>
      (!statusFilter || o.status === statusFilter) &&
      (!q || o.orderNumber.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q)),
  );

  return (
    <DashboardLayout role="admin">
      <PageHeader
        title="All Orders"
        description={viewOnly ? 'Orders from every restaurant. Filter to look at one.' : 'Every order. Search by order number or customer, or filter by status.'}
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1.5">
          <Label htmlFor="orders-search">Search orders</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="orders-search" type="search" className="pl-10" placeholder="Order number or customer name" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>
        <div className="space-y-1.5 sm:w-56">
          <Label htmlFor="orders-status">Status</Label>
          <select
            id="orders-status"
            className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All statuses</option>
            <option value="pending">Waiting for confirmation</option>
            <option value="confirmed">Confirmed</option>
            <option value="preparing">Preparing</option>
            <option value="ready">Ready</option>
            <option value="out-for-delivery">Out for delivery</option>
            <option value="delivered">Delivered</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>
      {loading && <LoadingState variant="table" label="Loading orders" />}
      {error && <ErrorState message={error} onRetry={() => {
            setError(null);
            setLoading(true);
            setReloadKey((k) => k + 1);
          }} />}
      {!loading && !error && visible.length === 0 && (
        <EmptyState
          icon={ClipboardList}
          title={orders.length ? 'No orders match your search' : 'No orders yet'}
          description={orders.length ? 'Try a different word or status.' : 'New orders will appear here.'}
          actionLabel={orders.length ? 'Clear search' : undefined}
          onAction={orders.length ? () => { setQuery(''); setStatusFilter(''); } : undefined}
        />
      )}
      {viewOnly && (
        <div className="mb-6">
          <label className="mb-1 block text-sm font-medium" htmlFor="orders-restaurant">
            Restaurant
          </label>
          <select
            id="orders-restaurant"
            className="h-11 w-full max-w-xs rounded-lg border border-input bg-transparent px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            value={restaurantFilter}
            onChange={(e) => {
              setLoading(true);
              setRestaurantFilter(e.target.value);
            }}
          >
            <option value="">All restaurants</option>
            {restaurants.map((restaurant) => (
              <option key={restaurant.id} value={restaurant.id}>
                {restaurant.name}
              </option>
            ))}
          </select>
        </div>
      )}
      {!loading && !error && visible.length > 0 && (
      <div className="overflow-x-auto rounded-2xl border border-border/60 bg-card">
        <table className="w-full text-[0.9375rem]">
          <caption className="sr-only">Orders, {visible.length} shown</caption>
          <thead>
            <tr className="border-b border-border/50 text-left text-muted-foreground">
              <th scope="col" className="p-4">Order</th>
              <th scope="col" className="p-4">Customer</th>
              <th scope="col" className="p-4">Type</th>
              <th scope="col" className="p-4">Status</th>
              <th scope="col" className="p-4">Payment</th>
              <th scope="col" className="p-4 text-right">Total</th>
              <th scope="col" className="p-4"><span className="sr-only">Receipt</span></th>
            </tr>
          </thead>
          <tbody>
            {visible.map((order) => (
              <tr key={order.id} className="border-b border-border/30 hover:bg-muted/30">
                <td className="p-4 font-medium">
                  <Link href={`/admin/orders/${order.id}`} className="text-violet-700 hover:underline dark:text-violet-300">
                    {order.orderNumber}
                  </Link>
                </td>
                <td className="p-4">{order.customerName}</td>
                <td className="p-4 capitalize">{order.type.replace('-', ' ')}</td>
                <td className="p-4"><StatusBadge status={order.status} /></td>
                <td className="p-4 capitalize">{order.paymentMethod === 'cod' ? 'cash on delivery' : order.paymentMethod} · {order.paymentStatus === 'pending' ? 'not paid' : order.paymentStatus}</td>
                <td className="p-4 text-right font-medium">{formatPrice(order.total)}</td>
                <td className="p-4 text-right"><PrintReceiptButton order={order} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
    </DashboardLayout>
  );
}
