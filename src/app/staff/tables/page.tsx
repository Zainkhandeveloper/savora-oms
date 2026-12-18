'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Users, CalendarClock, SprayCan, type LucideIcon } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { cn } from '@/lib/utils';
import { fetchJson, friendlyError } from '@/lib/errors';
import type { RestaurantTable, TableStatus } from '@/types';
import { toast } from 'sonner';
import { createClient, hasSupabaseConfig } from '@/lib/supabase/client';

/**
 * HCI changes on this page:
 * - Mapping / user control: instead of "tap to cycle" through 4 states (a mis-tap
 *   meant tapping 3 more times), the waiter picks the exact status directly.
 * - Perceptible information: every status has its own icon + word + colour, and a legend.
 */
const statusMeta: Record<TableStatus, { label: string; icon: LucideIcon; card: string; chip: string }> = {
  available: { label: 'Free', icon: CheckCircle2, card: 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/20', chip: 'bg-emerald-700 text-white' },
  occupied: { label: 'Occupied', icon: Users, card: 'border-red-400 bg-red-50 dark:bg-red-950/20', chip: 'bg-red-700 text-white' },
  reserved: { label: 'Reserved', icon: CalendarClock, card: 'border-amber-400 bg-amber-50 dark:bg-amber-950/20', chip: 'bg-amber-600 text-white' },
  cleaning: { label: 'Cleaning', icon: SprayCan, card: 'border-slate-400 bg-slate-50 dark:bg-slate-950/20', chip: 'bg-slate-700 text-white' },
};
const statuses = Object.keys(statusMeta) as TableStatus[];

export default function StaffTablesPage() {
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchJson<{ tables?: RestaurantTable[] }>('/api/settings?resource=tables')
      .then((d) => {
        setTables(d.tables ?? []);
        setError(null);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    if (!hasSupabaseConfig()) return;
    const supabase = createClient();
    const channel = supabase
      .channel('tables')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'restaurant_tables' }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

  const setStatus = async (table: RestaurantTable, next: TableStatus) => {
    if (next === table.status) return;
    const previous = table.status;
    setSavingId(table.id);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'table',
          id: table.id,
          status: next,
          currentOrderId: next === 'available' ? null : table.currentOrderId,
        }),
      });
      if (!res.ok) throw new Error('The table status was not saved.');
      // HCI (easy reversal): one tap to undo
      toast.success(`Table ${table.number} is now ${statusMeta[next].label}`, {
        action: { label: 'Undo', onClick: () => setStatus({ ...table, status: next }, previous) },
      });
      load();
    } catch (err) {
      toast.error(friendlyError(err));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <DashboardLayout role="waiter">
      <PageHeader title="Tables" description="Choose the status of each table. Changes are shared with all staff straight away." />

      <ul aria-label="What the colours mean" className="mb-6 flex flex-wrap gap-3 text-sm">
        {statuses.map((s) => {
          const Icon = statusMeta[s].icon;
          return (
            <li key={s} className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium', statusMeta[s].chip)}>
              <Icon className="h-4 w-4" aria-hidden="true" />
              {statusMeta[s].label}
            </li>
          );
        })}
      </ul>

      {loading && <LoadingState variant="cards" count={6} label="Loading tables" />}
      {error && <ErrorState message={error} onRetry={load} className="mb-6" />}

      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-4">
        {tables.map((table) => {
          const meta = statusMeta[table.status] ?? statusMeta.available;
          const Icon = meta.icon;
          return (
            <section
              key={table.id}
              aria-labelledby={`table-${table.id}`}
              className={cn('rounded-2xl border-2 p-4', meta.card, savingId === table.id && 'opacity-60')}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h2 id={`table-${table.id}`} className="text-2xl font-bold">Table {table.number}</h2>
                  <p className="text-sm text-muted-foreground">{table.seats} seats</p>
                </div>
                <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-semibold', meta.chip)}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {meta.label}
                </span>
              </div>
              <fieldset className="mt-4" disabled={savingId === table.id}>
                <legend className="mb-2 text-sm font-medium">Change status</legend>
                <div className="grid grid-cols-2 gap-2">
                  {statuses.map((s) => {
                    const SIcon = statusMeta[s].icon;
                    const selected = table.status === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setStatus(table, s)}
                        className={cn(
                          'flex min-h-11 items-center justify-center gap-1.5 rounded-lg border-2 bg-background px-2 text-sm font-medium transition-colors',
                          selected ? 'border-foreground font-bold' : 'border-border hover:bg-muted',
                        )}
                      >
                        <SIcon className="h-4 w-4" aria-hidden="true" />
                        {statusMeta[s].label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </section>
          );
        })}
      </div>
      {!loading && !error && !tables.length && (
        <p className="text-muted-foreground">No tables have been set up yet. Ask a manager to add tables in Settings.</p>
      )}
    </DashboardLayout>
  );
}
