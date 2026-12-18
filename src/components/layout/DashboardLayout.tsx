'use client';

import { DashboardSidebar } from '@/components/layout/DashboardSidebar';
import { useAuth } from '@/contexts/auth-context';
import type { UserRole } from '@/types';

export function DashboardLayout({
  children,
  role,
}: {
  children: React.ReactNode;
  role: UserRole;
}) {
  const { user } = useAuth();
  // Always prefer the authenticated role so hardcoded page props cannot escalate nav
  const effectiveRole = user?.role ?? role;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-violet-50/30 dark:to-violet-950/10">
      <DashboardSidebar role={effectiveRole} />
      <main id="main-content" tabIndex={-1} className="lg:pl-64">
        <div className="px-4 pb-8 pt-16 sm:px-6 lg:px-8 lg:py-10">{children}</div>
      </main>
    </div>
  );
}
