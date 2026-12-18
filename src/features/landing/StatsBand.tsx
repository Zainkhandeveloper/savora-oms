import { Clock, Store, UtensilsCrossed, LayoutGrid } from 'lucide-react';
import { TiltCard } from '@/components/motion/TiltCard';

/** Live numbers from the database; each counts up when scrolled into view (data-count-up). */
export function StatsBand({
  stats,
}: {
  stats: { dishes: number; restaurants: number; categories: number; avgPrepMinutes: number };
}) {
  const items = [
    { icon: UtensilsCrossed, value: `${stats.dishes}`, label: 'Dishes on the menu' },
    { icon: Store, value: `${stats.restaurants}`, label: 'Partner restaurants' },
    { icon: LayoutGrid, value: `${stats.categories}`, label: 'Food categories' },
    { icon: Clock, value: `${stats.avgPrepMinutes} min`, label: 'Average preparation time' },
  ].filter((i) => !i.value.startsWith('0'));

  if (!items.length) return null;

  return (
    <section aria-label="Savora in numbers" className="relative py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ul data-reveal-stagger="scale" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {items.map(({ icon: Icon, value, label }) => (
            <li key={label}>
              <TiltCard className="h-full rounded-2xl">
                <div className="animated-border flex h-full flex-col items-center gap-2 rounded-2xl p-6 text-center shadow-lg">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/30">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span data-count-up className="text-4xl font-bold tracking-tight">
                    {value}
                  </span>
                  <span className="text-sm text-muted-foreground">{label}</span>
                </div>
              </TiltCard>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
