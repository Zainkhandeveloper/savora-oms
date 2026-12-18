'use client';

import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { StockAlertsBanner } from '@/components/shared/StockAlertsBanner';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { INVENTORY_UNITS, unitKindFor } from '@/lib/inventory-units';
import type { Ingredient } from '@/types';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, AlertTriangle, XCircle } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { can } from '@/lib/rbac/permissions';
import { useConfirm } from '@/components/shared/ConfirmDialog';
import { fetchJson, type Json } from '@/lib/errors';

const empty = {
  name: '',
  unit: 'kg',
  quantity: 0,
  minStock: 0,
  expiryDate: '',
  supplier: '',
};

export default function AdminInventoryPage() {
  const confirm = useConfirm();
  const { user } = useAuth();
  const manageInventory = can(user?.role, 'inventory:manage');
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Ingredient | null>(null);
  const [form, setForm] = useState(empty);

  const load = () =>
    fetchJson<Json>('/api/inventory')
      .then((d) => setIngredients(d.ingredients ?? []))
      .catch((err: Error) => toast.error(`Couldn’t load this list. ${err.message}`));

  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    const payload = {
      ...form,
      unitKind: unitKindFor(form.unit),
      expiryDate: form.expiryDate || undefined,
      supplier: form.supplier || undefined,
    };
    const res = await fetch(editing ? `/api/inventory/${editing.id}` : '/api/inventory', {
      method: editing ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error ?? 'The ingredient was not saved. Please try again.');
      return;
    }
    toast.success(editing ? 'Updated' : 'Created');
    setOpen(false);
    setEditing(null);
    setForm(empty);
    load();
  };

  const remove = async (id: string, name: string) => {
    if (
      !(await confirm({
        title: `Delete "${name}"?`,
        description: 'This ingredient will be removed from inventory and from any recipes that use it. This cannot be undone.',
      }))
    )
      return;
    await fetch(`/api/inventory/${id}`, { method: 'DELETE' });
    toast.success('Deleted');
    load();
  };

  return (
    <DashboardLayout role="admin">
      <PageHeader
        title="Inventory"
        description={
          manageInventory
            ? 'Track stock by weight, piece, or volume — linked dishes deduct on order confirm'
            : 'View stock levels. Only an administrator can change or delete inventory.'
        }
      >
        {manageInventory && <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button
              className="bg-gradient-to-r from-violet-600 to-indigo-600"
              onClick={() => {
                setEditing(null);
                setForm(empty);
              }}
            >
              <Plus className="mr-2 h-4 w-4" /> Add Ingredient
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? 'Edit Ingredient' : 'New Ingredient'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label htmlFor="f-name">Name</Label>
                <Input id="f-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="f-unit-type">Unit type</Label>
                <select id="f-unit-type"
                  className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                >
                  {INVENTORY_UNITS.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-muted-foreground">
                  Same unit is used when linking this item on a menu recipe.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="f-quantity-on-hand">Quantity on hand</Label>
                  <Input id="f-quantity-on-hand"
                    type="number"
                    step="any"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <Label htmlFor="f-low-stock-alert-at">Low-stock alert at</Label>
                  <Input id="f-low-stock-alert-at"
                    type="number"
                    step="any"
                    value={form.minStock}
                    onChange={(e) => setForm({ ...form, minStock: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="f-expiry">Expiry</Label>
                <Input id="f-expiry"
                  type="date"
                  value={form.expiryDate}
                  onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="f-supplier">Supplier</Label>
                <Input id="f-supplier"
                  value={form.supplier}
                  onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                />
              </div>
              <Button onClick={save} className="w-full bg-gradient-to-r from-violet-600 to-indigo-600">
                Save
              </Button>
            </div>
          </DialogContent>
        </Dialog>}
      </PageHeader>

      <StockAlertsBanner />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ingredients.map((ing) => {
          const pct = Math.min(100, (ing.quantity / Math.max(ing.minStock * 2, 1)) * 100);
          const isOut = ing.quantity <= 0;
          const isLow = !isOut && ing.quantity <= ing.minStock;
          return (
            <div
              key={ing.id}
              className={cn(
                'rounded-2xl border bg-card p-5',
                isOut
                  ? 'border-red-400 ring-1 ring-red-300'
                  : isLow
                    ? 'border-amber-300 ring-1 ring-amber-200'
                    : 'border-border/60',
              )}
            >
              <div className="flex items-center justify-between">
                <p className="font-semibold">{ing.name}</p>
                <div className="flex gap-1">
                  {isOut && <Badge variant="destructive"><XCircle aria-hidden="true" />Out of stock</Badge>}
                  {isLow && <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-200"><AlertTriangle aria-hidden="true" />Low stock</Badge>}
                  {manageInventory && (
                    <>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Edit ${ing.name}`}
                    onClick={() => {
                      setEditing(ing);
                      setForm({
                        name: ing.name,
                        unit: ing.unit,
                        quantity: ing.quantity,
                        minStock: ing.minStock,
                        expiryDate: ing.expiryDate ?? '',
                        supplier: ing.supplier ?? '',
                      });
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button size="icon" variant="ghost" aria-label={`Delete ${ing.name}`} onClick={() => remove(ing.id, ing.name)}>
                    <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                  </Button>
                    </>
                  )}
                </div>
              </div>
              <p className="mt-1 text-2xl font-bold">
                {ing.quantity}{' '}
                <span className="text-sm font-normal text-muted-foreground">{ing.unit}</span>
              </p>
              <Progress value={pct} className="mt-3" />
              <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                <span>
                  Alert ≤ {ing.minStock} {ing.unit}
                </span>
                {ing.expiryDate && <span>Expires: {ing.expiryDate}</span>}
              </div>
              {ing.supplier && (
                <p className="mt-1 text-xs text-muted-foreground">Supplier: {ing.supplier}</p>
              )}
            </div>
          );
        })}
      </div>
    </DashboardLayout>
  );
}
