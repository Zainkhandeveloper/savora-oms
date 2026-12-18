import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Magnetic } from '@/components/motion/Magnetic';

export function CTASection() {
  return (
    <section className="py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          data-scrub-scale
          className="relative overflow-hidden rounded-3xl ring-1 ring-white/20 bg-gradient-to-br from-violet-600 via-indigo-700 to-fuchsia-700 px-8 py-16 text-center text-white shadow-2xl shadow-violet-700/30 sm:px-16"
        >
          <div aria-hidden="true" className="animate-blob pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-pink-400/30 blur-3xl" />
          <div aria-hidden="true" className="animate-blob pointer-events-none absolute -bottom-20 -right-10 h-72 w-72 rounded-full bg-amber-300/25 blur-3xl [animation-delay:-5s]" />
          <span aria-hidden="true" className="animate-float pointer-events-none absolute left-8 top-8 text-5xl">🍕</span>
          <span aria-hidden="true" className="animate-float pointer-events-none absolute bottom-8 right-10 text-5xl [animation-delay:-2s]">🍜</span>
          <div className="relative">
            <h2 data-reveal="up" className="text-3xl font-bold sm:text-5xl">Ready to Order?</h2>
            <p data-reveal="up" data-reveal-delay="0.1" className="mx-auto mt-4 max-w-xl text-lg text-violet-100">
              Join thousands of satisfied customers. Order now and experience premium dining at your fingertips.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Magnetic>
                <Button size="lg" variant="secondary" className="px-8 shadow-xl" asChild>
                  <Link href="/menu">
                    Order now
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </Magnetic>
              <Magnetic>
                <Button size="lg" variant="outline" className="border-white/30 bg-white/10 px-8 text-white hover:bg-white/20 hover:text-white" asChild>
                  <Link href="/signup">Create a free account</Link>
                </Button>
              </Magnetic>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
