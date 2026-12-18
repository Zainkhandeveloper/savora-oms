/**
 * Endless ribbon of dish names. Decorative (aria-hidden): the same dishes are listed
 * properly in the Featured section. Pauses on hover; stops when motion is reduced.
 */
export function DishMarquee({ names }: { names: string[] }) {
  const words = names.length ? names : ['Biryani', 'Karahi', 'Nihari', 'Seekh Kebab', 'Naan', 'Haleem'];
  const icons = ['🍛', '🔥', '🥘', '✨', '🌶️', '🍢'];
  const row = words.map((w, i) => (
    <span key={`${w}-${i}`} className="flex items-center gap-6 px-6">
      <span>{w}</span>
      <span className="text-2xl">{icons[i % icons.length]}</span>
    </span>
  ));
  return (
    <div aria-hidden="true" className="marquee relative -rotate-1 overflow-hidden border-y bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-600 py-4 text-white shadow-xl">
      <div className="animate-marquee flex w-max text-2xl font-bold tracking-tight sm:text-3xl">
        {row}
        {row}
      </div>
    </div>
  );
}
