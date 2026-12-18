import MarketingNavbar from '@/components/layout/MarketingNavbar';
import MarketingFooter from '@/components/layout/MarketingFooter';

/**
 * Shared frame for sign-in, sign-up and password pages.
 * HCI (consistency): every account page has the same layout, and each has a
 * <main> landmark so keyboard / screen-reader users can jump to the form.
 */
export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-background to-indigo-50 dark:from-violet-950/20 dark:via-background dark:to-indigo-950/20">
      <MarketingNavbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12"
      >
        <div className="w-full max-w-md">{children}</div>
      </main>
      <MarketingFooter />
    </div>
  );
}
