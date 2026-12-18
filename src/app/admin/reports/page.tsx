'use client';

import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPrice } from '@/lib/config';
import type { AnalyticsSummary } from '@/types';
import { ChartFigure } from '@/components/shared/ChartFigure';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { fetchJson } from '@/lib/errors';

export default function AdminReportsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    fetchJson<{ analytics: AnalyticsSummary }>('/api/analytics')
      .then((d) => setAnalytics(d.analytics))
      .catch((err: Error) => setError(err.message));
  }, [reloadKey]);

  if (!analytics)
    return (
      <DashboardLayout role="admin">
        <PageHeader title="Reports" description="Sales by day and your best-selling dishes." />
        {error ? (
          <ErrorState message={error} onRetry={() => {
            setError(null);
            setReloadKey((k) => k + 1);
          }} />
        ) : (
          <LoadingState variant="cards" count={2} label="Loading reports" />
        )}
      </DashboardLayout>
    );
  const totalRevenue = analytics.revenueTrend.reduce((n, d) => n + d.revenue, 0);

  return (
    <DashboardLayout role="admin">
      <PageHeader title="Reports" description="Sales by day and your best-selling dishes." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/60 bg-card/60">
          <CardHeader><CardTitle>Revenue by Day</CardTitle></CardHeader>
          <CardContent>
            <ChartFigure
              summary={`Total over ${analytics.revenueTrend.length} days: ${formatPrice(totalRevenue)}.`}
              columns={['Date', 'Revenue']}
              rows={analytics.revenueTrend.map((d) => [d.date, formatPrice(d.revenue)])}
            >
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.revenueTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={(v) => v.slice(5)} />
                <YAxis tickFormatter={(v) => `Rs. ${Math.round(Number(v) / 100)}`} />
                <Tooltip formatter={(v) => formatPrice(Number(v))} />
                <Bar dataKey="revenue" fill="#7C3AED" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            </ChartFigure>
          </CardContent>
        </Card>
        <Card className="border-border/60 bg-card/60">
          <CardHeader><CardTitle>Top Dishes by Revenue</CardTitle></CardHeader>
          <CardContent>
            <ol className="space-y-3">
              {analytics.popularDishes.map((dish, i) => (
                <li key={dish.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100 text-sm font-bold text-violet-800 dark:bg-violet-950 dark:text-violet-200">{i + 1}</span>
                    <span className="font-medium">{dish.name}</span>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatPrice(dish.revenue)}</p>
                    <p className="text-sm text-muted-foreground">{dish.count} orders</p>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
