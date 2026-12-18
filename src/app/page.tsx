import MarketingNavbar from '@/components/layout/MarketingNavbar';
import MarketingFooter from '@/components/layout/MarketingFooter';
import { HeroSection } from '@/features/landing/HeroSection';
import { TestimonialsSection } from '@/features/landing/TestimonialsSection';
import { CTASection } from '@/features/landing/CTASection';
import { FeaturedDishes } from '@/features/landing/FeaturedDishes';
import { StatsBand } from '@/features/landing/StatsBand';
import { DishMarquee } from '@/features/landing/DishMarquee';
import { HowItWorks } from '@/features/landing/HowItWorks';
import { getSettings } from '@/services/order-service';
import { getCategories, getHomeStats, getMenuItems } from '@/services/menu-service';
import type { MenuCategory, MenuItem, RestaurantSettings } from '@/types';

/**
 * Performance: the home page is built on the server and cached, then rebuilt at most
 * once a minute (and straight away when an admin edits settings or the menu).
 */
export const revalidate = 60;

type HomeStats = Awaited<ReturnType<typeof getHomeStats>>;

async function loadHomeData(): Promise<{
  settings: RestaurantSettings | null;
  featured: MenuItem[];
  categories: MenuCategory[];
  stats: HomeStats;
}> {
  const [settings, featured, categories, stats] = await Promise.allSettled([
    getSettings(),
    getMenuItems({ featured: true }),
    getCategories(),
    getHomeStats(),
  ]);
  return {
    settings: settings.status === 'fulfilled' ? settings.value : null,
    featured: featured.status === 'fulfilled' ? featured.value : [],
    categories: categories.status === 'fulfilled' ? categories.value : [],
    stats:
      stats.status === 'fulfilled'
        ? stats.value
        : { dishes: 0, restaurants: 0, categories: 0, avgPrepMinutes: 0 },
  };
}

export default async function HomePage() {
  const { settings, featured, categories, stats } = await loadHomeData();

  return (
    <>
      <MarketingNavbar />
      <main id="main-content" tabIndex={-1}>
        <HeroSection settings={settings} />
        <StatsBand stats={stats} />
        <DishMarquee names={featured.map((d) => d.name).slice(0, 12)} />
        <div id="featured" className="scroll-mt-20">
          <FeaturedDishes
            featured={featured}
            categories={categories}
            title={settings?.featuredTitle}
            subtitle={settings?.featuredSubtitle}
          />
        </div>
        <HowItWorks />
        <TestimonialsSection />
        <CTASection />
      </main>
      <MarketingFooter />
    </>
  );
}
