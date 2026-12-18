import MarketingNavbar from '@/components/layout/MarketingNavbar';
import MarketingFooter from '@/components/layout/MarketingFooter';
import { siteConfig } from '@/lib/config';

export const metadata = { title: 'Terms of Service' };

export default function TermsPage() {
  return (
    <>
      <MarketingNavbar />
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8 prose prose-gray">
        <h1>Terms of Service</h1>
        <p>Last updated: {new Date().toLocaleDateString()}</p>
        <p>By using {siteConfig.name}&apos;s platform, you agree to these terms of service.</p>
        <h2>Orders and Payments</h2>
        <p>All orders are subject to availability. Prices are displayed in Pakistani Rupees (Rs.) and include applicable taxes. Payment is processed at the time of order placement unless cash on delivery is selected.</p>
        <h2>Cancellations and Refunds</h2>
        <p>Orders may be cancelled before preparation begins. Refunds for card payments are processed within 5-10 business days.</p>
        <h2>Account Responsibilities</h2>
        <p>You are responsible for maintaining the confidentiality of your account credentials and for all activities under your account.</p>
        <h2>Contact</h2>
        <p>Questions about these terms? Contact {siteConfig.email}.</p>
      </main>
      <MarketingFooter />
    </>
  );
}
