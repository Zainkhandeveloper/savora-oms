'use client';

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { MenuBrowser } from '@/features/menu/MenuBrowser';

export default function CustomerDashboard() {
  return (
    <DashboardLayout role="customer">
      <PageHeader
        title="Menu"
        description="Find a dish and add it to your cart. Tap the heart to save favourites."
      />
      <MenuBrowser />
    </DashboardLayout>
  );
}
