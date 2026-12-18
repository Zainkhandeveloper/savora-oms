'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { PriorityBadge } from '@/components/shared/PriorityBadge';
import { ErrorState } from '@/components/shared/ErrorState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { useUIStore } from '@/stores/ui-store';
import { cn } from '@/lib/utils';
import { fetchJson, friendlyError } from '@/lib/errors';
import { createClient, hasSupabaseConfig } from '@/lib/supabase/client';
import type { Order, OrderStatus } from '@/types';
import {
  BellRing,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  Inbox,
  PackageCheck,
  Undo2,
  Volume2,
  VolumeX,
  type LucideIcon,
} from 'lucide-react';
import { PrintReceiptButton } from '@/features/orders/PrintReceiptButton';
import { toast } from 'sonner';

/**
 * Kitchen display. HCI changes (see HCI_Implementation_Progress.md):
 * - PACT: used in a noisy, busy kitchen, viewed from a distance, with a touch screen.
 * - Columns have an ICON + NAME + coloured top bar (not colour alone).
 * - High priority shown as a text badge, not only a red ring.
 * - New orders: sound (generated in the browser, no file needed) + a toast that
 *   names the order + a "NEW" label on the card (deaf / hard-of-hearing cooks).
 * - Waiting time turns into a warning with an icon after 15 minutes.
 * - "Back to preparing" undoes a mistaken "Ready" (easy reversal).
 * - Large buttons for touch (Fitts's law).
 */
const LATE_AFTER_MIN = 15;

const columns: { status: OrderStatus; label: string; hint: string; icon: LucideIcon; bar: string }[] = [
  { status: 'confirmed', label: 'New', hint: 'Waiting to start', icon: Inbox, bar: 'border-blue-600' },
  { status: 'preparing', label: 'Preparing', hint: 'Being cooked now', icon: ChefHat, bar: 'border-orange-600' },
  { status: 'ready', label: 'Ready', hint: 'Waiting for the waiter', icon: PackageCheck, bar: 'border-emerald-600' },
  { status: 'completed', label: 'Completed', hint: 'Last 5 orders', icon: CheckCircle2, bar: 'border-slate-500' },
];

/** Short two-tone chime using the Web Audio API (the old code pointed at an mp3 that did not exist). */
function playChime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + i * 0.18 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.32);
    });
  } catch {
    /* audio not available: the visual alerts still work */
  }
}

export default function KitchenDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [preparingLimit, setPreparingLimit] = useState(5);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  // Current time, refreshed every 30 s so "waiting N min" stays correct.
  const [now, setNow] = useState(() => Date.now());
  const { soundEnabled, setSoundEnabled } = useUIStore();
  const knownIdsRef = useRef<Set<string> | null>(null);
  // Read through a ref so toggling sound does not tear down the realtime channel and timers.
  const soundEnabledRef = useRef(soundEnabled);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  // The preparing limit rarely changes: load it once, not on every 15 s poll.
  useEffect(() => {
    fetchJson<{ settings?: { maxPreparingOrders?: number } }>('/api/settings?resource=settings')
      .then((d) => {
        const limit = Number(d.settings?.maxPreparingOrders);
        if (limit > 0) setPreparingLimit(limit);
      })
      .catch(() => setPreparingLimit(5));
  }, []);

  const load = useCallback(() => {
    fetchJson<{ orders?: Order[] }>('/api/orders?status=confirmed,preparing,ready,completed')
      .then((data) => {
        const list = (data.orders ?? []).filter((o: Order) =>
          ['confirmed', 'preparing', 'ready', 'completed'].includes(o.status),
        );
        const incoming = list.filter((o) => o.status === 'confirmed');
        const known = knownIdsRef.current;
        if (known) {
          const fresh = incoming.filter((o) => !known.has(o.id));
          if (fresh.length) {
            if (soundEnabledRef.current) playChime();
            // HCI: the visual alert names the order, so nobody has to rely on sound
            fresh.forEach((o) =>
              toast.info(`New order ${o.orderNumber}${o.tableNumber ? ` · Table ${o.tableNumber}` : ''}`, {
                icon: <BellRing className="size-5" aria-hidden="true" />,
                duration: 10000,
              }),
            );
            setNewIds((prev) => new Set([...prev, ...fresh.map((o) => o.id)]));
          }
        }
        knownIdsRef.current = new Set(list.map((o) => o.id));
        setOrders(list);
        setError(null);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    load();
    const hasConfig = hasSupabaseConfig();
    // A burst of order changes (e.g. one order with many items) arrives as many events:
    // reload once after they settle instead of once per event.
    let debounce: ReturnType<typeof setTimeout> | undefined;
    const scheduleLoad = () => {
      clearTimeout(debounce);
      debounce = setTimeout(load, 400);
    };
    const channel = hasConfig
      ? createClient()
          .channel('kitchen-orders')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, scheduleLoad)
          .subscribe()
      : null;

    const interval = setInterval(load, 15000);
    const ticker = setInterval(() => setNow(Date.now()), 30000);
    return () => {
      clearTimeout(debounce);
      clearInterval(interval);
      clearInterval(ticker);
      if (channel && hasConfig) {
        try {
          createClient().removeChannel(channel);
        } catch {
          /* ignore */
        }
      }
    };
  }, [load]);

  const updateStatus = async (order: Order, status: OrderStatus) => {
    const preparingNow = orders.filter((o) => o.status === 'preparing').length;
    if (status === 'preparing' && order.status === 'confirmed' && preparingNow >= preparingLimit) {
      toast.error(`The kitchen is full: ${preparingLimit} orders are already being prepared. Finish one first.`);
      return;
    }
    setBusyId(order.id);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Could not update the order');
      setNewIds((prev) => {
        const next = new Set(prev);
        next.delete(order.id);
        return next;
      });
      if (status === 'ready') {
        toast.success(`Order ${order.orderNumber} is ready`, {
          action: { label: 'Undo', onClick: () => updateStatus({ ...order, status: 'ready' }, 'preparing') },
        });
      } else {
        toast.success(`Order ${order.orderNumber} moved to ${status === 'preparing' ? 'Preparing' : status}`);
      }
      load();
    } catch (err) {
      toast.error(friendlyError(err, 'Could not update the order'));
    } finally {
      setBusyId(null);
    }
  };

  const minutesWaiting = (createdAt: string) =>
    Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 60000));

  const preparingCount = orders.filter((o) => o.status === 'preparing').length;
  const preparingFull = preparingCount >= preparingLimit;

  return (
    <DashboardLayout role="kitchen">
      <PageHeader title="Kitchen Display" description="New orders appear here automatically. Start cooking, then mark each order Ready.">
        <div className="flex items-center gap-3 rounded-xl border bg-card px-4 py-2">
          {soundEnabled ? <Volume2 className="h-5 w-5" aria-hidden="true" /> : <VolumeX className="h-5 w-5" aria-hidden="true" />}
          <Label htmlFor="kitchen-sound" className="text-base">
            Sound for new orders
          </Label>
          <Switch
            id="kitchen-sound"
            checked={soundEnabled}
            onCheckedChange={(on) => {
              setSoundEnabled(on);
              if (on) playChime(); // immediate feedback: let the cook hear what it sounds like
            }}
          />
        </div>
      </PageHeader>

      {error && (
        <ErrorState
          title="The board is not updating"
          message={`${error} The orders shown may be out of date.`}
          onRetry={load}
          className="mb-6"
        />
      )}

      <p className="sr-only" aria-live="polite">
        {loaded && `${orders.filter((o) => o.status === 'confirmed').length} new orders, ${preparingCount} preparing, ${orders.filter((o) => o.status === 'ready').length} ready.`}
      </p>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {columns.map((col) => {
          const matches = orders.filter((o) => o.status === col.status);
          const colOrders =
            col.status === 'completed'
              ? [...matches].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5)
              : matches;
          const ColIcon = col.icon;
          return (
            <section key={col.status} aria-labelledby={`col-${col.status}`} className="flex min-h-0 flex-col">
              <div className={cn('mb-3 border-t-4 pt-2', col.bar)}>
                <div className="flex items-center gap-2">
                  <ColIcon className="h-5 w-5" aria-hidden="true" />
                  <h2 id={`col-${col.status}`} className="text-lg font-bold">
                    {col.label}
                  </h2>
                  <Badge variant="secondary" className="text-sm">
                    {col.status === 'preparing' ? `${matches.length} of ${preparingLimit}` : colOrders.length}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {col.status === 'preparing' && preparingFull ? 'Full: finish an order before starting another' : col.hint}
                </p>
              </div>
              <div className="max-h-[calc(100vh-260px)] space-y-3 overflow-y-auto pr-1">
                {loaded && colOrders.length === 0 && (
                  <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">
                    No orders here
                  </p>
                )}
                {colOrders.map((order) => {
                  const mins = minutesWaiting(order.createdAt);
                  const late = mins >= LATE_AFTER_MIN && col.status !== 'completed';
                  const isNew = newIds.has(order.id) && col.status === 'confirmed';
                  return (
                    <Card
                      key={order.id}
                      className={cn(
                        'border-border/60 bg-card',
                        order.priority === 'high' && 'ring-2 ring-red-600',
                        isNew && 'ring-2 ring-blue-600 animate-glow animate-in fade-in slide-in-from-top-4 duration-500',
                      )}
                    >
                      <CardContent className="space-y-3 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-xl font-bold">#{order.orderNumber}</h3>
                          {isNew && (
                            <Badge className="bg-blue-700 text-sm font-bold text-white">
                              <BellRing aria-hidden="true" />
                              NEW
                            </Badge>
                          )}
                        </div>
                        <PriorityBadge priority={order.priority} />
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                          <span className="capitalize text-muted-foreground">{order.type.replace('-', ' ')}</span>
                          {order.tableNumber && <span className="font-semibold">Table {order.tableNumber}</span>}
                          {col.status !== 'completed' && (
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 font-medium',
                                late ? 'rounded bg-red-100 px-1.5 text-red-900 dark:bg-red-950 dark:text-red-200' : 'text-muted-foreground',
                              )}
                            >
                              {late ? <Flame className="h-4 w-4" aria-hidden="true" /> : <Clock className="h-4 w-4" aria-hidden="true" />}
                              {late ? `Waiting ${mins} min, running late` : `${mins} min ago`}
                            </span>
                          )}
                        </div>
                        <ul className="space-y-1">
                          {order.items.map((item) => (
                            <li key={item.id} className="text-base font-medium">
                              <span className="font-bold">{item.quantity} ×</span> {item.name}
                              {item.notes && <span className="block text-sm font-normal text-muted-foreground">“{item.notes}”</span>}
                            </li>
                          ))}
                        </ul>
                        {order.notes && (
                          <p className="rounded-md bg-amber-100 px-2 py-1 text-sm font-medium text-amber-950 dark:bg-amber-950 dark:text-amber-100">
                            Note: {order.notes}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2">
                          {col.status === 'confirmed' && (
                            <Button
                              size="lg"
                              className="flex-1"
                              disabled={preparingFull || busyId === order.id}
                              onClick={() => updateStatus(order, 'preparing')}
                            >
                              <ChefHat className="h-5 w-5" aria-hidden="true" />
                              {preparingFull ? 'Kitchen full' : 'Start cooking'}
                            </Button>
                          )}
                          {col.status === 'preparing' && (
                            <Button
                              size="lg"
                              className="flex-1 bg-emerald-700 text-white hover:bg-emerald-800"
                              disabled={busyId === order.id}
                              onClick={() => updateStatus(order, 'ready')}
                            >
                              <PackageCheck className="h-5 w-5" aria-hidden="true" />
                              Mark ready
                            </Button>
                          )}
                          {col.status === 'ready' && (
                            <Button
                              variant="outline"
                              className="flex-1"
                              disabled={busyId === order.id}
                              onClick={() => updateStatus(order, 'preparing')}
                            >
                              <Undo2 className="h-4 w-4" aria-hidden="true" />
                              Back to preparing
                            </Button>
                          )}
                          <PrintReceiptButton order={order} className="flex-1" />
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </DashboardLayout>
  );
}
