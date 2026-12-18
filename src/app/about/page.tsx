import MarketingNavbar from '@/components/layout/MarketingNavbar';
import MarketingFooter from '@/components/layout/MarketingFooter';
import { siteConfig } from '@/lib/config';

export const metadata = { title: 'About Us' };

export default function AboutPage() {
  return (
    <>
      <MarketingNavbar />
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-bold">About {siteConfig.name}</h1>
        <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
          {siteConfig.name} brings authentic Pakistani cuisine together with a modern order
          management platform. From karahi and biryani to tikka and chai, we serve favourites
          for dine-in, takeaway, and delivery across Islamabad.
        </p>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          Our system connects customers, waiters, kitchen staff, and managers so every order
          is accurate and on time — priced clearly in Pakistani Rupees (Rs.).
        </p>
        <p className="mt-4 text-muted-foreground">
          Visit us at {siteConfig.address}. Call {siteConfig.phone}.
        </p>
      </main>
      <MarketingFooter />
    </>
  );
}
