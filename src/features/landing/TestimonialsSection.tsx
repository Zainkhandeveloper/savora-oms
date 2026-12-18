import { Star, Quote } from 'lucide-react';
import { ThemedSpotlight } from '@/components/motion/ThemedSpotlight';

const testimonials = [
  {
    name: 'Fatima Ahmed',
    role: 'Regular Guest',
    text: 'The chicken biryani tastes just like home. Ordering through the app is quick and the kitchen always gets it right.',
    rating: 5,
  },
  {
    name: 'Bilal Hussain',
    role: 'Office Customer',
    text: 'Best karahi in Blue Area. Real-time order tracking is a game changer for our lunch orders.',
    rating: 5,
  },
  {
    name: 'Maryam Ali',
    role: 'Food Lover',
    text: 'Seekh kebabs and mango lassi are our family favourites. Delivery is always on time.',
    rating: 5,
  },
];

export function TestimonialsSection() {
  return (
    <section className="relative overflow-hidden bg-muted/30 py-20">
      <div aria-hidden="true" className="animate-blob pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-violet-500/15 blur-3xl" />
      <div aria-hidden="true" className="animate-blob pointer-events-none absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-pink-500/15 blur-3xl [animation-delay:-6s]" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 data-reveal="scale" className="text-3xl font-bold tracking-tight sm:text-4xl">What Our Guests Say</h2>
          <p data-reveal="up" data-reveal-delay="0.1" className="mt-3 text-muted-foreground">
            Trusted by thousands of happy diners
          </p>
        </div>
        <ul data-reveal-stagger="up" className="mt-12 grid gap-6 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <li key={t.name} className={i === 1 ? 'md:translate-y-8' : undefined}>
              <ThemedSpotlight className="h-full rounded-2xl transition-transform duration-300 hover:-translate-y-1">
                <figure className="relative p-6">
                  <Quote className="h-8 w-8 text-violet-500 animate-float" aria-hidden="true" />
                  <blockquote className="mt-4 text-muted-foreground">&ldquo;{t.text}&rdquo;</blockquote>
                  <figcaption className="mt-6 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-pink-500 font-bold text-white">
                        {t.name[0]}
                      </span>
                      <div>
                        <p className="font-semibold text-foreground">{t.name}</p>
                        <p className="text-sm text-muted-foreground">{t.role}</p>
                      </div>
                    </div>
                    <div className="flex gap-0.5" role="img" aria-label={`Rated ${t.rating} out of 5`}>
                      {Array.from({ length: t.rating }).map((_, j) => (
                        <Star key={j} className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
                      ))}
                    </div>
                  </figcaption>
                </figure>
              </ThemedSpotlight>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
