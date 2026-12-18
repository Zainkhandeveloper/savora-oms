import {
  Ban,
  CheckCircle2,
  ChefHat,
  CircleDot,
  Clock,
  PackageCheck,
  ThumbsUp,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { OrderStatus } from '@/types';

/**
 * HCI: Perceptible information / never rely on colour alone.
 * Every order status has a unique ICON + plain-English LABEL + colour, so
 * colour-blind users and screen readers get the same meaning.
 * One component = consistent status display across customer, staff and admin.
 */
const statusMeta: Record<OrderStatus, { label: string; icon: LucideIcon; className: string }> = {
  pending: { label: 'Waiting for confirmation', icon: Clock, className: 'bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200' },
  confirmed: { label: 'Confirmed', icon: ThumbsUp, className: 'bg-blue-100 text-blue-900 dark:bg-blue-950/50 dark:text-blue-200' },
  preparing: { label: 'Preparing', icon: ChefHat, className: 'bg-orange-100 text-orange-900 dark:bg-orange-950/50 dark:text-orange-200' },
  ready: { label: 'Ready', icon: PackageCheck, className: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200' },
  'out-for-delivery': { label: 'Out for delivery', icon: Truck, className: 'bg-indigo-100 text-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200' },
  delivered: { label: 'Delivered', icon: CheckCircle2, className: 'bg-green-100 text-green-900 dark:bg-green-950/50 dark:text-green-200' },
  completed: { label: 'Completed', icon: CheckCircle2, className: 'bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-slate-100' },
  cancelled: { label: 'Cancelled', icon: Ban, className: 'bg-red-100 text-red-900 dark:bg-red-950/50 dark:text-red-200' },
};

export function getStatusLabel(status: string) {
  return statusMeta[status as OrderStatus]?.label ?? status.replace(/-/g, ' ');
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const meta = statusMeta[status as OrderStatus];
  const Icon = meta?.icon ?? CircleDot;
  return (
    <Badge className={cn('gap-1.5 px-2.5 py-1 text-sm', meta?.className ?? 'bg-muted text-foreground', className)}>
      <Icon className="size-3.5!" aria-hidden="true" />
      <span>Status: </span>
      {meta?.label ?? status.replace(/-/g, ' ')}
    </Badge>
  );
}
