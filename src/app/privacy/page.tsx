import MarketingNavbar from '@/components/layout/MarketingNavbar';
import MarketingFooter from '@/components/layout/MarketingFooter';
import { siteConfig } from '@/lib/config';

export const metadata = { title: 'Privacy Policy' };

export default function PrivacyPage() {
  return (
    <>
      <MarketingNavbar />
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8 prose prose-gray">
        <h1>Privacy Policy</h1>
        <p>Last updated: {new Date().toLocaleDateString()}</p>
        <p>{siteConfig.name} (&quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) is committed to protecting your privacy. This policy explains how we collect, use, and safeguard your personal information when you use our restaurant order management platform.</p>
        <h2>Information We Collect</h2>
        <p>We collect information you provide directly, including name, email, phone number, delivery addresses, and payment information when you place orders or create an account.</p>
        <h2>How We Use Your Information</h2>
        <p>We use your information to process orders, send confirmations, improve our services, and communicate with you about your account and orders.</p>
        <h2>Data Security</h2>
        <p>We implement industry-standard security measures including encrypted connections and secure payment processing through Stripe.</p>
        <h2>Contact</h2>
        <p>For privacy-related inquiries, contact us at {siteConfig.email}.</p>
      </main>
      <MarketingFooter />
    </>
  );
}
