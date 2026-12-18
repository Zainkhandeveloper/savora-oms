'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/auth-context';
import { ADMIN_PLUS, can } from '@/lib/rbac/permissions';
import type { RestaurantSettings } from '@/types';
import { toast } from 'sonner';
import { PhoneField } from '@/components/shared/PhoneField';
import { formatPrice } from '@/lib/config';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { fetchJson, friendlyError } from '@/lib/errors';

export default function AdminSettingsPage() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const canLanding = can(user?.role, 'landing:manage');
  const canConfigureKitchen = ADMIN_PLUS.includes(user?.role ?? 'customer');

  useEffect(() => {
    fetchJson<{ settings: RestaurantSettings }>('/api/settings?resource=settings')
      .then((d) => setSettings(d.settings))
      .catch((err: Error) => setLoadError(err.message));
  }, [reloadKey]);

  const save = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'settings', ...settings }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Settings were not saved.');
      setSettings(data.settings);
      toast.success('Settings saved. Customers see the changes straight away.');
    } catch (e) {
      toast.error(friendlyError(e, 'Settings were not saved.'));
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return (
      <DashboardLayout role="admin">
        <PageHeader title="Settings" description="Restaurant details, prices and kitchen limits." />
        {loadError ? (
          <ErrorState message={loadError} onRetry={() => {
            setLoadError(null);
            setReloadKey((k) => k + 1);
          }} />
        ) : (
          <LoadingState label="Loading settings" />
        )}
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="admin">
      <PageHeader title="Settings" description="Restaurant details, prices and kitchen limits. Remember to save.">
        <Button
          onClick={save}
          disabled={saving}
          className="bg-gradient-to-r from-violet-600 to-indigo-600"
        >
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
      </PageHeader>

      <div className="grid max-w-3xl gap-6">
        {canLanding && (
          <Card className="border-border/60 bg-card/60">
            <CardHeader>
              <CardTitle className="text-lg">Landing page (Superadmin)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="f-restaurant-name">Restaurant name</Label>
                <Input id="f-restaurant-name"
                  className="mt-1"
                  value={settings.name}
                  onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="f-tagline">Tagline</Label>
                <Input id="f-tagline"
                  className="mt-1"
                  value={settings.tagline}
                  onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="f-hero-eyebrow">Small label above the home-page title</Label>
                <Input id="f-hero-eyebrow"
                  className="mt-1"
                  value={settings.heroEyebrow}
                  onChange={(e) => setSettings({ ...settings, heroEyebrow: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="f-hero-title">Home-page main title</Label>
                <Input id="f-hero-title"
                  className="mt-1"
                  value={settings.heroTitle}
                  onChange={(e) => setSettings({ ...settings, heroTitle: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="f-hero-subtitle">Home-page subtitle</Label>
                <Textarea id="f-hero-subtitle"
                  className="mt-1"
                  value={settings.heroSubtitle}
                  onChange={(e) => setSettings({ ...settings, heroSubtitle: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="f-featured-section-title">Featured section title</Label>
                <Input id="f-featured-section-title"
                  className="mt-1"
                  value={settings.featuredTitle}
                  onChange={(e) => setSettings({ ...settings, featuredTitle: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="f-featured-section-subtitle">Featured section subtitle</Label>
                <Input id="f-featured-section-subtitle"
                  className="mt-1"
                  value={settings.featuredSubtitle}
                  onChange={(e) => setSettings({ ...settings, featuredSubtitle: e.target.value })}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Featured dishes themselves are controlled in Menu → toggle “Landing featured” on
                each item (and upload matching photos there).
              </p>
            </CardContent>
          </Card>
        )}

        <Card className="border-border/60 bg-card/60">
          <CardHeader>
            <CardTitle className="text-lg">Contact & operations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {(
              [
                ['email', 'Email'],
                ['supportEmail', 'Support Email'],
                ['phone', 'Phone'],
                ['address', 'Address'],
                ['openingHours', 'Opening Hours'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <Label htmlFor={`f-contact-${key}`}>{label}</Label>
                {key === 'phone' ? (
                  <PhoneField
                    id={`f-contact-${key}`}
                    className="mt-1"
                    value={settings.phone}
                    onChange={(phone) => setSettings({ ...settings, phone })}
                  />
                ) : (
                  <Input
                    id={`f-contact-${key}`}
                    className="mt-1"
                    value={settings[key]}
                    onChange={(e) => setSettings({ ...settings, [key]: e.target.value })}
                  />
                )}
              </div>
            ))}
            {!canLanding && (
              <div>
                <Label htmlFor="f-restaurant-name-2">Restaurant Name</Label>
                <Input id="f-restaurant-name-2" className="mt-1" value={settings.name} disabled />
                <p className="mt-1 text-xs text-muted-foreground">
                  Only Superadmin can change branding / landing copy.
                </p>
              </div>
            )}
            <div>
              <Label htmlFor="f-tax-rate">Tax rate</Label>
              <Input id="f-tax-rate"
                className="mt-1"
                type="number"
                step="0.01"
                min={0}
                max={1}
                aria-describedby="f-tax-rate-hint"
                value={settings.taxRate}
                onChange={(e) => setSettings({ ...settings, taxRate: Number(e.target.value) })}
              />
              {/* HCI (match with real world): show the value in the unit people think in */}
              <p id="f-tax-rate-hint" className="mt-1 text-sm text-muted-foreground">
                Written as a decimal: 0.05 means 5%. Current value = {Math.round(Number(settings.taxRate || 0) * 1000) / 10}%.
              </p>
            </div>
            <div>
              <Label htmlFor="f-delivery-fee-paisa">Delivery fee (in paisa)</Label>
              <Input id="f-delivery-fee-paisa"
                className="mt-1"
                type="number"
                min={0}
                aria-describedby="f-delivery-fee-hint"
                value={settings.deliveryFee}
                onChange={(e) => setSettings({ ...settings, deliveryFee: Number(e.target.value) })}
              />
              <p id="f-delivery-fee-hint" className="mt-1 text-sm text-muted-foreground">
                100 paisa = Rs. 1. Customers will see {formatPrice(Number(settings.deliveryFee || 0))}.
              </p>
            </div>
            <div>
              <Label htmlFor="f-orders-preparing-at-once">Orders preparing at once</Label>
              <Input id="f-orders-preparing-at-once"
                className="mt-1"
                type="number"
                min={1}
                disabled={!canConfigureKitchen}
                value={settings.maxPreparingOrders ?? 5}
                onChange={(e) =>
                  setSettings({ ...settings, maxPreparingOrders: Number(e.target.value) })
                }
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Kitchen cannot start another order once this many are already preparing.
                {canConfigureKitchen ? '' : ' Only an administrator can change this.'}
              </p>
            </div>
            <div>
              <Label htmlFor="f-free-delivery-threshold-paisa">Free delivery for orders above (in paisa)</Label>
              <Input id="f-free-delivery-threshold-paisa"
                className="mt-1"
                type="number"
                min={0}
                aria-describedby="f-free-delivery-hint"
                value={settings.freeDeliveryThreshold}
                onChange={(e) =>
                  setSettings({ ...settings, freeDeliveryThreshold: Number(e.target.value) })
                }
              />
              <p id="f-free-delivery-hint" className="mt-1 text-sm text-muted-foreground">
                = {formatPrice(Number(settings.freeDeliveryThreshold || 0))}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
