'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { Badge } from '@/components/ui/badge';
import { formatPrice } from '@/lib/config';
import { ClipboardList, Users, CheckCircle2, Banknote } from 'lucide-react';

interface StaffRow {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
  ordersHandled: number;
  ordersCompleted: number;
  activeOrders: number;
  revenue: number;
}

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/staff')
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        setStaff(d.staff ?? []);
      })
      .catch(() => setError('Could not load staff performance'));
  }, []);

  const handled = staff.reduce((sum, row) => sum + row.ordersHandled, 0);
  const completed = staff.reduce((sum, row) => sum + row.ordersCompleted, 0);
  const revenue = staff.reduce((sum, row) => sum + row.revenue, 0);

  return (
    <DashboardLayout role="admin">
      <PageHeader
        title="Staff performance"
        description="Waiters, kitchen, and managers — orders they handled and completed"
      />

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Staff" value={String(staff.length)} icon={Users} />
        <StatCard title="Orders handled" value={String(handled)} icon={ClipboardList} />
        <StatCard title="Completed" value={String(completed)} icon={CheckCircle2} />
        <StatCard title="Completed revenue" value={formatPrice(revenue)} icon={Banknote} />
      </div>

      <div className="mt-8 overflow-x-auto rounded-2xl border border-border/60 bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border/50 text-left text-muted-foreground">
              <th scope="col" className="p-4">Name</th>
              <th scope="col" className="p-4">Role</th>
              <th scope="col" className="p-4">Phone</th>
              <th scope="col" className="p-4 text-right">Handled</th>
              <th scope="col" className="p-4 text-right">Active</th>
              <th scope="col" className="p-4 text-right">Completed</th>
              <th scope="col" className="p-4 text-right">Revenue</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((row) => (
              <tr key={row.id} className="border-b border-border/30">
                <td className="p-4">
                  <p className="font-medium">{row.name}</p>
                  <p className="text-xs text-muted-foreground">{row.email}</p>
                </td>
                <td className="p-4"><Badge variant="outline" className="capitalize">{row.role}</Badge></td>
                <td className="p-4">{row.phone || '—'}</td>
                <td className="p-4 text-right">{row.ordersHandled}</td>
                <td className="p-4 text-right">{row.activeOrders}</td>
                <td className="p-4 text-right">{row.ordersCompleted}</td>
                <td className="p-4 text-right font-medium">{formatPrice(row.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!staff.length && (
          <p className="p-6 text-sm text-muted-foreground">
            {error || 'No waiter, kitchen, or manager accounts yet.'}
          </p>
        )}
      </div>
    </DashboardLayout>
  );
}
