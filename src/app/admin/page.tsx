'use client';

import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { ChartFigure } from '@/components/shared/ChartFigure';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { fetchJson } from '@/lib/errors';
import { DollarSign, ShoppingCart, Users, AlertTriangle, TrendingUp } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { StockAlertsBanner } from '@/components/shared/StockAlertsBanner';
import { StatCard } from '@/components/shared/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/lib/config';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import type { AnalyticsSummary } from '@/types';

const COLORS = ['#7C3AED', '#4F46E5', '#06B6D4', '#10B981', '#F59E0B'];

export default function AdminDashboard() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [staff, setStaff] = useState<{ id: string; name: string; role: string; ordersHandled: number; ordersCompleted: number; revenue: number }[]>([]);

  const isSuperadmin = user?.role === 'superadmin';

  useEffect(() => {
    fetchJson<{ analytics: AnalyticsSummary }>('/api/analytics')
      .then((d) => setAnalytics(d.analytics))
      .catch((err: Error) => setError(err.message));
    if (user && user.role !== 'superadmin') {
      fetchJson<{ staff?: typeof staff }>('/api/staff')
        .then((d) => setStaff(d.staff ?? []))
        .catch(() => setStaff([]));
    }
  }, [user, reloadKey]);

  const dashboardTitle =
    user?.role === 'manager'
      ? 'Manager Dashboard'
      : user?.role === 'superadmin'
        ? 'Super Admin Dashboard'
        : 'Admin Dashboard';

  if (!analytics) {
    return (
      <DashboardLayout role="admin">
        <PageHeader title={dashboardTitle} description="How the restaurant is doing today and this week." />
        {error ? (
          <ErrorState title="We couldn’t load the dashboard" message={error} onRetry={() => {
            setError(null);
            setReloadKey((k) => k + 1);
          }} />
        ) : (
          <LoadingState variant="cards" count={4} label="Loading dashboard" />
        )}
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="admin">
      <PageHeader title={dashboardTitle} description="How the restaurant is doing today and this week." />
      {!isSuperadmin && <StockAlertsBanner />}

      <div className={`grid gap-6 sm:grid-cols-2 ${isSuperadmin ? 'lg:grid-cols-4' : 'lg:grid-cols-5'}`}>
        {/* HCI (honest feedback): the old cards showed made-up "+12.5%" trends; only real numbers are shown now */}
        <StatCard title="Revenue" value={formatPrice(analytics.revenue)} icon={DollarSign} />
        <StatCard title="Orders" value={String(analytics.orders)} icon={ShoppingCart} />
        <StatCard title="Customers" value={String(analytics.customers)} icon={Users} />
        {!isSuperadmin && (
          <StatCard title="Inventory Alerts" value={String(analytics.inventoryAlerts)} changeType={analytics.inventoryAlerts > 0 ? 'negative' : 'neutral'} change={analytics.inventoryAlerts > 0 ? 'Needs attention' : 'All good'} icon={AlertTriangle} />
        )}
        <StatCard title="Average order value" value={formatPrice(analytics.averageOrderValue)} icon={TrendingUp} />
      </div>

      {!isSuperadmin && <Card className="mt-8 border-border/60 bg-card">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Staff performance</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/admin/staff">View all</Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {staff.length === 0 ? (
            <p className="text-sm text-muted-foreground">No staff activity yet.</p>
          ) : (
            staff.slice(0, 5).map((row) => (
              <div key={row.id} className="flex items-center justify-between rounded-xl border border-border/50 px-3 py-2 text-sm">
                <div>
                  <p className="font-medium">{row.name}</p>
                  <p className="text-xs capitalize text-muted-foreground">{row.role}</p>
                </div>
                <div className="text-right">
                  <p>{row.ordersCompleted} completed</p>
                  <p className="text-xs text-muted-foreground">{row.ordersHandled} handled · {formatPrice(row.revenue)}</p>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card className="border-border/60 bg-card">
          <CardHeader><CardTitle>Revenue Trend</CardTitle></CardHeader>
          <CardContent>
            <ChartFigure
              summary={summarise(analytics.revenueTrend.map((d) => ({ label: d.date, value: d.revenue })), (v) => formatPrice(v), 'revenue')}
              columns={['Date', 'Revenue']}
              rows={analytics.revenueTrend.map((d) => [d.date, formatPrice(d.revenue)])}
            >
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={analytics.revenueTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.9 0 0)" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickFormatter={(v) => `Rs. ${Math.round(Number(v) / 100)}`}
                />
                <Tooltip formatter={(v) => formatPrice(Number(v))} />
                <Line type="monotone" dataKey="revenue" stroke="#6D28D9" strokeWidth={3} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
            </ChartFigure>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card">
          <CardHeader><CardTitle>Orders Per Day</CardTitle></CardHeader>
          <CardContent>
            <ChartFigure
              summary={summarise(analytics.ordersPerDay.map((d) => ({ label: d.date, value: d.count })), (v) => `${v} orders`, 'orders')}
              columns={['Date', 'Orders']}
              rows={analytics.ordersPerDay.map((d) => [d.date, d.count])}
            >
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={analytics.ordersPerDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.9 0 0)" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#4F46E5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            </ChartFigure>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card">
          <CardHeader><CardTitle>Popular Dishes</CardTitle></CardHeader>
          <CardContent>
            <ChartFigure
              summary={
                analytics.popularDishes.length
                  ? `Most ordered dish: ${analytics.popularDishes[0].name} (${analytics.popularDishes[0].count} orders).`
                  : 'No dishes ordered yet.'
              }
              columns={['Dish', 'Orders']}
              rows={analytics.popularDishes.map((d) => [d.name, d.count])}
            >
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={analytics.popularDishes} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                  {analytics.popularDishes.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            </ChartFigure>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-card">
          <CardHeader><CardTitle>Customer Retention</CardTitle></CardHeader>
          <CardContent>
            <ChartFigure
              summary="Returning customers compared with new customers, month by month (see the legend under the chart)."
              columns={['Month', 'Returning', 'New']}
              rows={analytics.customerRetention.map((d) => [d.month, d.returning, d.new])}
            >
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={analytics.customerRetention}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="returning" fill="#7C3AED" name="Returning" radius={[4, 4, 0, 0]} />
                <Bar dataKey="new" fill="#06B6D4" name="New" radius={[4, 4, 0, 0]} />
                {/* HCI: a text legend so the two colours are named */}
                <Legend />
              </BarChart>
            </ResponsiveContainer>
            </ChartFigure>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}

/** One plain-English sentence describing a series (for screen readers and quick reading). */
function summarise(points: { label: string; value: number }[], fmt: (v: number) => string, noun: string) {
  if (!points.length) return `No ${noun} data yet.`;
  const total = points.reduce((n, p) => n + p.value, 0);
  const best = points.reduce((a, b) => (b.value > a.value ? b : a));
  return `${points.length} days shown. Total ${fmt(total)}. Highest on ${best.label} with ${fmt(best.value)}.`;
}
