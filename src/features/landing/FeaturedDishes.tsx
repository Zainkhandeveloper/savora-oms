import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MenuItemCard } from '@/features/menu/MenuItemCard';
import { CategoriesSection } from '@/features/landing/CategoriesSection';
import type { MenuItem, MenuCategory } from '@/types';

/** Data is loaded on the server by the home page, so dishes are in the first HTML. */
export function FeaturedDishes({
  featured,
  categories,
  title,
  subtitle,
}: {
  featured: MenuItem[];
  categories: MenuCategory[];
  title?: string;
  subtitle?: string;
}) {
  return (
    <>
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 data-reveal="left" className="text-3xl font-bold tracking-tight sm:text-4xl">
                {title || 'Featured Dishes'}
              </h2>
              <p data-reveal="left" data-reveal-delay="0.1" className="mt-3 text-muted-foreground">{subtitle || "Chef's special selections"}</p>
            </div>
            <Button variant="ghost" asChild>
              <Link href="/menu">
                View the full menu <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
          <div data-reveal-stagger="up" className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((item) => (
              <MenuItemCard key={item.id} item={item} />
            ))}
            {!featured.length && (
              <p className="col-span-full text-sm text-muted-foreground">
                Featured dishes will appear here soon. In the meantime,{' '}
                <Link href="/menu" className="font-medium text-violet-700 underline underline-offset-4 dark:text-violet-300">
                  browse the full menu
                </Link>
                .
              </p>
            )}
          </div>
        </div>
      </section>
      {categories.length > 0 && <CategoriesSection categories={categories} />}
    </>
  );
}
