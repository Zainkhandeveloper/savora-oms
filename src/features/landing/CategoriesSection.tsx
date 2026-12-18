import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { RemoteImage } from '@/components/shared/RemoteImage';
import { TiltCard } from '@/components/motion/TiltCard';
import type { MenuCategory } from '@/types';

export function CategoriesSection({ categories }: { categories: MenuCategory[] }) {
  return (
    <section className="py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 data-reveal="blur" className="text-3xl font-bold tracking-tight sm:text-4xl">
            Browse by <span className="text-gradient-animate">Category</span>
          </h2>
          <p data-reveal="up" data-reveal-delay="0.1" className="mt-3 text-muted-foreground">
            Find your perfect dish from our curated menu
          </p>
        </div>
        <div data-reveal-stagger="flip" className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => (
            <TiltCard key={cat.id} className="rounded-2xl">
              <Link
                href={`/menu?category=${cat.id}`}
                className="group relative block overflow-hidden rounded-2xl shadow-lg transition-shadow duration-300 hover:shadow-2xl hover:shadow-violet-600/20"
              >
                <div className="relative aspect-[4/3] overflow-hidden">
                  <div data-parallax="0.15" className="absolute -inset-y-[10%] inset-x-0">
                    <RemoteImage
                      src={cat.image}
                      alt=""
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <div className="absolute bottom-0 p-5">
                    <h3 className="text-xl font-bold text-white">{cat.name}</h3>
                    <p className="mt-1 text-sm text-white/85 line-clamp-2">{cat.description}</p>
                    {/* HCI: no hover-only content (touch and keyboard users never "hover") */}
                    <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-white underline-offset-4 group-hover:underline">
                      View dishes{' '}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            </TiltCard>
          ))}
        </div>
      </div>
    </section>
  );
}
