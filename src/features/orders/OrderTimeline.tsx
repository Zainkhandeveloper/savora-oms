'use client';

import { useEffect, useState } from 'react';
import { Check, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { OrderStatus, OrderTimelineEvent } from '@/types';

const statusSteps: { status: OrderStatus; label: string }[] = [
  { status: 'pending', label: 'Order Placed' },
  { status: 'confirmed', label: 'Confirmed' },
  { status: 'preparing', label: 'Preparing' },
  { status: 'ready', label: 'Ready' },
  { status: 'completed', label: 'Completed' },
];


interface OrderTimelineProps {
  timeline: OrderTimelineEvent[];
  currentStatus: OrderStatus;
  type: string;
}

export function OrderTimeline({ timeline, currentStatus, type }: OrderTimelineProps) {
  const steps =
    type === 'delivery' && (currentStatus === 'out-for-delivery' || currentStatus === 'delivered')
      ? [
          ...statusSteps.slice(0, 4),
          { status: 'out-for-delivery' as OrderStatus, label: 'Out for Delivery' },
          { status: 'delivered' as OrderStatus, label: 'Delivered' },
        ]
      : statusSteps;

  const currentIdx = steps.findIndex((s) => s.status === currentStatus);

  // HCI: an ordered list with "current step" marked in text (not colour only),
  // so screen readers and colour-blind users know exactly where the order is.
  return (
    <ol className="space-y-0" aria-label="Order progress">
      {steps.map((step, idx) => {
        const event = timeline.find((e) => e.status === step.status);
        const isComplete = idx <= currentIdx;
        const isCurrent = idx === currentIdx;

        return (
          <li key={step.status} className="flex gap-4" aria-current={isCurrent ? 'step' : undefined}>
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  'flex h-8 w-8 animate-in zoom-in items-center justify-center rounded-full border-2 duration-300',
                  isComplete
                    ? 'border-violet-600 bg-violet-600 text-white'
                    : 'border-muted bg-muted',
                  isCurrent && 'animate-glow scale-110',
                )}
              >
                {isComplete ? <Check className="h-4 w-4" aria-hidden="true" /> : <Circle className="h-3 w-3" aria-hidden="true" />}
              </div>
              {idx < steps.length - 1 && (
                // The line fills downwards as the order moves on to the next step.
                <div className="relative h-12 w-0.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <span
                    className={cn(
                      'absolute inset-0 origin-top bg-gradient-to-b from-violet-600 to-indigo-500 transition-transform duration-700 ease-out motion-reduce:transition-none',
                      idx < currentIdx ? 'scale-y-100' : 'scale-y-0',
                    )}
                    style={{ transitionDelay: `${idx * 120}ms` }}
                  />
                </div>
              )}
            </div>
            <div className="pb-8">
              <p className={cn('font-medium', isCurrent && 'font-bold text-violet-700 dark:text-violet-300')}>
                {step.label}
                {isCurrent && <span className="ml-2 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-900 dark:bg-violet-900 dark:text-violet-100">Now</span>}
                {!isCurrent && isComplete && <span className="sr-only"> (done)</span>}
                {!isComplete && <span className="sr-only"> (not yet)</span>}
              </p>
              {event && (
                <p className="text-sm text-muted-foreground">
                  {new Date(event.timestamp).toLocaleString()}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Polls an order. Also reports an error message, so the page can show a clear
 * error + retry instead of an endless spinner (HCI: visibility of system status).
 */
export function useOrderPollingState(orderId: string, interval = 5000) {
  const [order, setOrder] = useState<import('@/types').Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const res = await fetch(`/api/orders/${orderId}`);
        if (res.ok) {
          const data = await res.json();
          setOrder(data.order);
          setError(null);
        } else if (res.status === 404) {
          setError('We couldn\u2019t find this order. Check the link, or open it from My Orders.');
        } else if (res.status === 401 || res.status === 403) {
          setError('Please sign in with the account that placed this order.');
        } else {
          setError('We couldn\u2019t load this order right now.');
        }
      } catch {
        setError('We can\u2019t reach the server. Check your internet connection.');
      }
    };
    fetchOrder();
    const timer = setInterval(fetchOrder, interval);
    return () => clearInterval(timer);
  }, [orderId, interval, attempt]);

  return { order, error, retry: () => setAttempt((a) => a + 1) };
}

export function useOrderPolling(orderId: string, interval = 5000) {
  const [order, setOrder] = useState<import('@/types').Order | null>(null);

  useEffect(() => {
    const fetchOrder = async () => {
      const res = await fetch(`/api/orders/${orderId}`).catch(() => null);
      if (res?.ok) {
        const data = await res.json();
        setOrder(data.order);
      }
    };
    fetchOrder();
    const timer = setInterval(fetchOrder, interval);
    return () => clearInterval(timer);
  }, [orderId, interval]);

  return order;
}
