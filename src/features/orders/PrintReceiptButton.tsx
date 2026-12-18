'use client';

import { Printer } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { printOrderReceipt } from '@/features/orders/print-receipt';
import type { Order } from '@/types';

const printable = new Set(['ready', 'completed', 'delivered']);

export function PrintReceiptButton({
  order,
  size = 'sm',
  className,
}: {
  order: Order;
  size?: 'sm' | 'default';
  className?: string;
}) {
  if (!printable.has(order.status)) return null;

  return (
    <Button
      type="button"
      size={size}
      variant="outline"
      className={className}
      aria-label={`Print receipt for order ${order.orderNumber}`}
      onClick={() => {
        printOrderReceipt(order).catch((error) => {
          toast.error(error instanceof Error ? error.message : 'The receipt could not be printed. Check the printer and try again.');
        });
      }}
    >
      <Printer className="h-4 w-4" aria-hidden="true" />
      Print receipt
    </Button>
  );
}
