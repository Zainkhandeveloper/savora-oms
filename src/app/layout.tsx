import type { Metadata } from 'next';
import { Inter, Poppins } from 'next/font/google';
import './globals.css';
import { ThemeProvider, themeInitScript } from '@/components/providers/ThemeProvider';
import { AuthProvider } from '@/contexts/auth-context';
import { Providers } from '@/components/providers/Providers';
import { siteConfig } from '@/lib/config';
import { a11yInitScript } from '@/lib/a11y-prefs';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'], // 800 was never used
  variable: '--font-poppins',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: `${siteConfig.name} | Restaurant Order Management`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: 'restaurant, food delivery, dine-in, takeaway, order management, menu, online ordering',
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.description,
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${poppins.variable}`}>
      <head>
        {/* Applies the saved light/dark theme before the first paint (no flash). */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript + a11yInitScript }} />
      </head>
      {/* suppressHydrationWarning: browser extensions (e.g. ColorZilla) add attributes to <body> */}
      <body className="min-h-screen font-sans antialiased" suppressHydrationWarning>
        {/* HCI: keyboard and screen-reader users can jump straight past the navigation */}
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <ThemeProvider>
          <AuthProvider>
            <Providers>{children}</Providers>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
