import { cn } from '@/lib/utils';
import { TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  icon: LucideIcon;
  className?: string;
}

export function StatCard({ title, value, change, changeType = 'neutral', icon: Icon, className }: StatCardProps) {
  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-border/60 bg-card p-6 shadow-lg transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-violet-600/10',
        className,
      )}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 to-indigo-500/5 opacity-0 transition-opacity group-hover:opacity-100" />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          {/* key: a new value gets a fresh element, so the count-up never writes over a newer number */}
          <p key={value} data-count-up className="mt-2 text-3xl font-bold tracking-tight">
            {value}
          </p>
          {change && (
            <p
              className={cn(
                'mt-1 flex items-center gap-1 text-sm font-medium',
                changeType === 'positive' && 'text-emerald-700 dark:text-emerald-300',
                changeType === 'negative' && 'text-red-700 dark:text-red-300',
                changeType === 'neutral' && 'text-muted-foreground',
              )}
            >
              {/* HCI: direction shown by an arrow icon too, not only red/green */}
              {changeType === 'positive' && <TrendingUp className="h-4 w-4" aria-hidden="true" />}
              {changeType === 'negative' && <TrendingDown className="h-4 w-4" aria-hidden="true" />}
              {change}
            </p>
          )}
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
