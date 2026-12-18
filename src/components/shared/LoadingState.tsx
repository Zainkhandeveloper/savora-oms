import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/**
 * HCI: Visibility of system status. Skeleton placeholders show the shape of
 * what is coming, and screen readers hear "Loading ..." via aria-busy + text.
 */
export function LoadingState({
  label = 'Loading',
  variant = 'list',
  count = 4,
  className,
}: {
  label?: string;
  variant?: 'list' | 'cards' | 'table';
  count?: number;
  className?: string;
}) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">{label}…</span>
      {variant === 'cards' ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-5">
          {Array.from({ length: count }).map((_, i) => (
            <div key={i} className="space-y-3 rounded-xl border p-4">
              <Skeleton className="h-40 w-full rounded-lg" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {Array.from({ length: count }).map((_, i) => (
            <Skeleton key={i} className={cn('w-full rounded-xl', variant === 'table' ? 'h-12' : 'h-20')} />
          ))}
        </div>
      )}
    </div>
  );
}
