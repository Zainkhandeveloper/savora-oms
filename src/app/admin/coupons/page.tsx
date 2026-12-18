'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { paisaToRupees, rupeesToPaisa } from '@/lib/config';
import { can } from '@/lib/rbac/permissions';
import { useAuth } from '@/contexts/auth-context';
import type { Coupon } from '@/types';
import { toast } from 'sonner';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useConfirm } from '@/components/shared/ConfirmDialog';
import { fetchJson, type Json } from '@/lib/errors';

type DiscountType = 'percentage' | 'fixed';

const emptyForm = {
  code: '',
  description: '',
  discountType: 'percentage' as DiscountType,
  amount: 10,
  minOrderRupees: 0,
  maxUses: 100,
  isActive: true,
  expiresAt: '',
};

function toDateInput(value?: string) {
  if (!value) return '';
  return value.slice(0, 10);
}

function formatExpiry(value?: string) {
  if (!value) return 'No expiry set';
  const date = new Date(value.length <= 10 ? `${value}T23:59:59` : value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function isExpired(value?: string) {
  if (!value) return false;
  const date = new Date(value.length <= 10 ? `${value}T23:59:59` : value);
  return !Number.isNaN(date.getTime()) && date < new Date();
}

export default function AdminCouponsPage() {
  const confirm = useConfirm();
  const { user } = useAuth();
  const manageCoupons = can(user?.role, 'coupons:manage');
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = () => {
    fetchJson<Json>('/api/coupons')
      .then((d) => setCoupons(d.coupons ?? []))
      .catch((err: Error) => toast.error(`Couldn’t load this list. ${err.message}`));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openEdit = (coupon: Coupon) => {
    setEditing(coupon);
    setForm({
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      amount:
        coupon.discountType === 'percentage'
          ? coupon.discountValue
          : paisaToRupees(coupon.discountValue),
      minOrderRupees: paisaToRupees(coupon.minOrderAmount),
      maxUses: coupon.maxUses,
      isActive: coupon.isActive,
      expiresAt: toDateInput(coupon.expiresAt),
    });
    setOpen(true);
  };

  const save = async () => {
    if (form.code.trim().length < 3) {
      toast.error('Code must be at least 3 characters');
      return;
    }
    if (form.description.trim().length < 5) {
      toast.error('Description must be at least 5 characters');
      return;
    }
    if (!form.amount || form.amount < 1) {
      toast.error('Enter a discount greater than 0');
      return;
    }
    if (form.discountType === 'percentage' && form.amount > 100) {
      toast.error('Percentage discount cannot exceed 100');
      return;
    }
    if (!form.maxUses || form.maxUses < 1) {
      toast.error('Max uses must be at least 1');
      return;
    }
    if (!form.expiresAt) {
      toast.error('Expiry date is required');
      return;
    }

    const payload = {
      code: form.code.trim().toUpperCase(),
      description: form.description.trim(),
      discountType: form.discountType,
      discountValue:
        form.discountType === 'percentage'
          ? Math.round(form.amount)
          : rupeesToPaisa(form.amount),
      minOrderAmount: rupeesToPaisa(form.minOrderRupees || 0),
      maxUses: Math.round(form.maxUses),
      isActive: form.isActive,
      expiresAt: `${form.expiresAt}T23:59:59`,
    };

    setSaving(true);
    try {
      const res = await fetch(editing ? `/api/coupons/${editing.id}` : '/api/coupons', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save coupon');
      toast.success(editing ? 'Coupon updated' : 'Coupon created');
      setOpen(false);
      setEditing(null);
      setForm(emptyForm);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'The coupon was not saved. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string, code: string) => {
    if (
      !(await confirm({
        title: `Delete coupon ${code}?`,
        description: 'Customers will no longer be able to use this code. This cannot be undone.',
      }))
    )
      return;
    const res = await fetch(`/api/coupons/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error || 'The coupon was not deleted. Please try again.');
      return;
    }
    toast.success('Coupon deleted');
    load();
  };

  return (
    <DashboardLayout role="admin">
      <PageHeader
        title="Coupons"
        description={
          manageCoupons
            ? 'Create, edit, and delete discount codes. Every coupon needs an expiry date.'
            : 'View discount codes. Only an administrator can change them.'
        }
      >
        {manageCoupons && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button
                className="bg-gradient-to-r from-violet-600 to-indigo-600"
                onClick={openCreate}
              >
                <Plus className="mr-2 h-4 w-4" /> Add Coupon
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>{editing ? 'Edit Coupon' : 'New Coupon'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label htmlFor="f-code">Code</Label>
                  <Input id="f-code"
                    value={form.code}
                    maxLength={20}
                    className="font-mono uppercase"
                    placeholder="WELCOME20"
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  />
                </div>
                <div>
                  <Label htmlFor="f-description">Description</Label>
                  <Textarea id="f-description"
                    value={form.description}
                    rows={2}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="f-discount-type">Discount type</Label>
                    <select id="f-discount-type"
                      className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      value={form.discountType}
                      onChange={(e) =>
                        setForm({ ...form, discountType: e.target.value as DiscountType })
                      }
                    >
                      <option value="percentage">Percentage</option>
                      <option value="fixed">Fixed amount (Rs.)</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="f-amount">{form.discountType === 'percentage' ? 'Percent off' : 'Amount off (Rs.)'}</Label>
                    <Input
                      id="f-amount"
                      type="number"
                      min={1}
                      max={form.discountType === 'percentage' ? 100 : undefined}
                      value={form.amount}
                      onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="f-minimum-order-rs">Minimum order (Rs.)</Label>
                    <Input id="f-minimum-order-rs"
                      type="number"
                      min={0}
                      value={form.minOrderRupees}
                      onChange={(e) => setForm({ ...form, minOrderRupees: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="f-max-uses">Max uses</Label>
                    <Input id="f-max-uses"
                      type="number"
                      min={1}
                      value={form.maxUses}
                      onChange={(e) => setForm({ ...form, maxUses: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="f-expiry-date">Expiry date</Label>
                  <Input id="f-expiry-date"
                    type="date"
                    required
                    value={form.expiresAt}
                    onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                  />
                  <p className="mt-1 text-xs text-muted-foreground">
                    The code stops working at the end of this day.
                  </p>
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="f-coupon-active">Active (customers can use it)</Label>
                  <Switch
                    id="f-coupon-active"
                    checked={form.isActive}
                    onCheckedChange={(v) => setForm({ ...form, isActive: v })}
                  />
                </div>
                <Button
                  type="button"
                  onClick={save}
                  disabled={saving}
                  className="w-full bg-gradient-to-r from-violet-600 to-indigo-600"
                >
                  {saving ? 'Saving...' : editing ? 'Update coupon' : 'Create coupon'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </PageHeader>

      {coupons.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">No coupons yet.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-4">
          {coupons.map((coupon) => {
            const expired = isExpired(coupon.expiresAt);
            return (
              <div
                key={coupon.id}
                className="flex h-full flex-col rounded-2xl border border-border/60 bg-card p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-lg font-bold">{coupon.code}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{coupon.description}</p>
                  </div>
                  {manageCoupons && (
                    <div className="flex shrink-0 gap-1">
                      <Button size="icon" variant="ghost" aria-label={`Edit coupon ${coupon.code}`} onClick={() => openEdit(coupon)}>
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button size="icon" variant="ghost" aria-label={`Delete coupon ${coupon.code}`} onClick={() => remove(coupon.id, coupon.code)}>
                        <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                      </Button>
                    </div>
                  )}
                </div>
                <p className="mt-4 text-2xl font-bold">
                  {coupon.discountType === 'percentage'
                    ? `${coupon.discountValue}%`
                    : `Rs. ${paisaToRupees(coupon.discountValue).toLocaleString('en-PK')}`}{' '}
                  <span className="text-sm font-normal text-muted-foreground">off</span>
                </p>
                <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                  <Badge variant={coupon.isActive && !expired ? 'default' : 'secondary'}>
                    {expired ? 'Expired' : coupon.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    Expires {formatExpiry(coupon.expiresAt)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Used {coupon.usedCount}/{coupon.maxUses}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
