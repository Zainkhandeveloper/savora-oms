'use client';

import { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { StockAlertsBanner } from '@/components/shared/StockAlertsBanner';
import { RemoteImage } from '@/components/shared/RemoteImage';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { formatPrice, paisaToRupees, rupeesToPaisa } from '@/lib/config';
import { ImageUploadField } from '@/components/shared/ImageUploadField';
import type { Ingredient, MenuCategory, MenuItem, Restaurant } from '@/types';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, AlertTriangle, XCircle } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { can } from '@/lib/rbac/permissions';
import { useConfirm } from '@/components/shared/ConfirmDialog';
import { fetchJson, type Json } from '@/lib/errors';

const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=400&h=300&fit=crop';

type RecipeRow = { ingredientId: string; quantityPerServing: number };

const emptyForm = {
  name: '',
  description: '',
  image: '',
  priceRupees: 450,
  categoryId: '',
  prepTimeMinutes: 15,
  isAvailable: true,
  isPopular: false,
  isFeatured: false,
  tags: '',
  recipe: [] as RecipeRow[],
};

export default function AdminMenuPage() {
  const confirm = useConfirm();
  const { user } = useAuth();
  const manageMenu = can(user?.role, 'menu:manage');
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [restaurantFilter, setRestaurantFilter] = useState('');
  const viewOnly = user?.role === 'superadmin';

  const load = useCallback(() => {
    const params = new URLSearchParams({ all: 'true' });
    if (viewOnly && restaurantFilter) params.set('restaurantId', restaurantFilter);
    fetch(`/api/menu?${params}`)
      .then((r) => r.json())
      .then((d) => {
        setItems(d.items ?? []);
        setCategories(d.categories ?? []);
        const firstCategory = d.categories?.[0]?.id;
        if (firstCategory) {
          setForm((f) => (f.categoryId ? f : { ...f, categoryId: firstCategory }));
        }
      });
    if (!viewOnly) {
      fetchJson<Json>('/api/inventory')
        .then((d) => setIngredients(d.ingredients ?? []))
        .catch((err: Error) => toast.error(`Couldn’t load this list. ${err.message}`));
    }
  }, [viewOnly, restaurantFilter]);

  useEffect(() => {
    if (!viewOnly) return;
    fetchJson<Json>('/api/restaurants')
      .then((d) => setRestaurants(d.restaurants ?? []))
      .catch((err: Error) => toast.error(`Couldn’t load this list. ${err.message}`));
  }, [viewOnly]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, categoryId: categories[0]?.id ?? '', recipe: [] });
    setOpen(true);
  };

  const openEdit = (item: MenuItem) => {
    setEditing(item);
    setForm({
      name: item.name,
      description: item.description,
      image: item.image,
      priceRupees: paisaToRupees(item.basePrice),
      categoryId: item.categoryId,
      prepTimeMinutes: item.prepTimeMinutes,
      isAvailable: item.isAvailable,
      isPopular: item.isPopular,
      isFeatured: item.isFeatured,
      tags: item.tags.join(', '),
      recipe: (item.recipe ?? []).map((r) => ({
        ingredientId: r.ingredientId,
        quantityPerServing: r.quantityPerServing,
      })),
    });
    setOpen(true);
  };

  const addRecipeRow = () => {
    const first = ingredients[0];
    if (!first) {
      toast.error('Add inventory items first (Admin → Inventory)');
      return;
    }
    setForm({
      ...form,
      recipe: [...form.recipe, { ingredientId: first.id, quantityPerServing: 1 }],
    });
  };

  const updateRecipeRow = (index: number, patch: Partial<RecipeRow>) => {
    setForm({
      ...form,
      recipe: form.recipe.map((r, i) => (i === index ? { ...r, ...patch } : r)),
    });
  };

  const removeRecipeRow = (index: number) => {
    setForm({ ...form, recipe: form.recipe.filter((_, i) => i !== index) });
  };

  const save = async () => {
    if (!form.name.trim()) {
      toast.error('Item name is required');
      return;
    }
    if (form.description.trim().length < 10) {
      toast.error('Description must be at least 10 characters');
      return;
    }
    if (!form.categoryId) {
      toast.error('Please select a category');
      return;
    }
    if (!form.priceRupees || form.priceRupees < 1) {
      toast.error('Enter a valid price in Rs.');
      return;
    }
    for (const r of form.recipe) {
      if (!r.ingredientId || !(r.quantityPerServing > 0)) {
        toast.error('Each recipe line needs an ingredient and an amount greater than 0.');
        return;
      }
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        image: form.image.trim() || DEFAULT_IMAGE,
        basePrice: rupeesToPaisa(form.priceRupees),
        categoryId: form.categoryId,
        prepTimeMinutes: form.prepTimeMinutes,
        isAvailable: form.isAvailable,
        isPopular: form.isPopular,
        isFeatured: form.isFeatured,
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        sizes: editing?.sizes ?? [],
        addons: editing?.addons ?? [],
        recipe: form.recipe,
      };
      const res = await fetch(editing ? `/api/menu/${editing.id}` : '/api/menu', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save menu item');
      toast.success(editing ? 'Item updated' : 'Item created');
      setOpen(false);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'The dish was not saved. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string, name: string) => {
    if (
      !(await confirm({
        title: `Delete "${name}" from the menu?`,
        description: 'Customers will no longer see or order this dish. This cannot be undone. Tip: switch off "Available" instead to hide it temporarily.',
      }))
    )
      return;
    const res = await fetch(`/api/menu/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      toast.error('The dish was not deleted. Please try again.');
      return;
    }
    toast.success('Deleted');
    load();
  };

  const toggleAvailability = async (id: string, isAvailable: boolean) => {
    await fetch(`/api/menu/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isAvailable }),
    });
    toast.success('Availability updated');
    load();
  };

  const toggleFeatured = async (id: string, isFeatured: boolean) => {
    await fetch(`/api/menu/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isFeatured }),
    });
    toast.success(isFeatured ? 'Added to landing Featured' : 'Removed from Featured');
    load();
  };

  const ingredientById = (id: string) => ingredients.find((i) => i.id === id);

  return (
    <DashboardLayout role="admin">
      <PageHeader
        title="Menu"
        description={
          viewOnly
            ? 'Look through every restaurant. Filter the list, then leave changes to that restaurant’s admin.'
            : manageMenu
              ? 'Link inventory recipes so stock deducts when orders are confirmed'
              : 'View the menu. Only an administrator can add, edit, or delete dishes.'
        }
      >
        {manageMenu && <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreate} className="bg-gradient-to-r from-violet-600 to-indigo-600">
              <Plus className="mr-2 h-4 w-4" /> Add Item
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing ? 'Edit Menu Item' : 'New Menu Item'}</DialogTitle>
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
                <Label htmlFor="f-description">Description</Label>
                <Textarea id="f-description"
                  aria-describedby="f-description-hint"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
                {/* HCI (error prevention): show the rule before saving, with a live count */}
                <p id="f-description-hint" className="mt-1 text-sm text-muted-foreground">
                  At least 10 characters ({form.description.trim().length} typed).
                </p>
              </div>
              <ImageUploadField
                label="Dish image"
                folder="menu"
                value={form.image}
                onChange={(image) => setForm({ ...form, image })}
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="f-price-rs">Price (Rs.)</Label>
                  <Input id="f-price-rs"
                    type="number"
                    min={1}
                    value={form.priceRupees}
                    onChange={(e) => setForm({ ...form, priceRupees: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <Label htmlFor="f-prep-min">Preparation time (minutes)</Label>
                  <Input id="f-prep-min"
                    type="number"
                    value={form.prepTimeMinutes}
                    onChange={(e) =>
                      setForm({ ...form, prepTimeMinutes: Number(e.target.value) })
                    }
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="f-category">Category</Label>
                <select id="f-category"
                  className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="f-tags-comma-separated">Tags (comma separated)</Label>
                <Input id="f-tags-comma-separated"
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                />
              </div>

              <div className="space-y-2 rounded-lg border border-border/60 p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Recipe / inventory use</Label>
                    <p className="text-xs text-muted-foreground">
                      Per 1 order — deducted when order is confirmed/preparing
                    </p>
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={addRecipeRow}>
                    <Plus className="mr-1 h-3.5 w-3.5" /> Add
                  </Button>
                </div>
                {!ingredients.length && (
                  <p className="text-xs text-amber-700 dark:text-amber-300">
                    No inventory items yet. Create them under Inventory first.
                  </p>
                )}
                {form.recipe.map((row, index) => {
                  const ing = ingredientById(row.ingredientId);
                  return (
                    <div key={index} className="flex items-end gap-2">
                      <div className="flex-1">
                        <Label className="text-xs">Ingredient</Label>
                        <select
                          className="mt-1 flex h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                          value={row.ingredientId}
                          onChange={(e) =>
                            updateRecipeRow(index, { ingredientId: e.target.value })
                          }
                        >
                          {ingredients.map((i) => (
                            <option key={i.id} value={i.id}>
                              {i.name} ({i.quantity} {i.unit} on hand)
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="w-28">
                        <Label className="text-xs">Qty ({ing?.unit ?? 'unit'})</Label>
                        <Input
                          type="number"
                          min={0.001}
                          step="any"
                          className="mt-1 h-9"
                          value={row.quantityPerServing}
                          onChange={(e) =>
                            updateRecipeRow(index, {
                              quantityPerServing: Number(e.target.value),
                            })
                          }
                        />
                      </div>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="shrink-0"
                        aria-label="Remove this ingredient row"
                        onClick={() => removeRecipeRow(index)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                      </Button>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col gap-3 rounded-lg border border-border/60 p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="f-available">Available</Label>
                    <p id="f-available-hint" className="text-sm text-muted-foreground">Show on customer menu</p>
                  </div>
                  <Switch
                    id="f-available"
                    aria-describedby="f-available-hint"
                    checked={form.isAvailable}
                    onCheckedChange={(v) => setForm({ ...form, isAvailable: v })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="f-popular">Popular</Label>
                    <p id="f-popular-hint" className="text-sm text-muted-foreground">Shows a “Popular” badge on the dish</p>
                  </div>
                  <Switch
                    id="f-popular"
                    aria-describedby="f-popular-hint"
                    checked={form.isPopular}
                    onCheckedChange={(v) => setForm({ ...form, isPopular: v })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="f-featured">Featured on home page</Label>
                    <p id="f-featured-hint" className="text-sm text-muted-foreground">Appears in “Featured Dishes” on the home page</p>
                  </div>
                  <Switch
                    id="f-featured"
                    aria-describedby="f-featured-hint"
                    checked={form.isFeatured}
                    onCheckedChange={(v) => setForm({ ...form, isFeatured: v })}
                  />
                </div>
              </div>
              <Button
                type="button"
                onClick={save}
                disabled={saving}
                className="w-full bg-gradient-to-r from-violet-600 to-indigo-600"
              >
                {saving ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>}
      </PageHeader>

      {manageMenu && <StockAlertsBanner />}

      {viewOnly && (
        <div className="mb-6">
          <label className="mb-1 block text-sm font-medium" htmlFor="menu-restaurant">
            Restaurant
          </label>
          <select
            id="menu-restaurant"
            className="h-10 w-full max-w-xs rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            value={restaurantFilter}
            onChange={(e) => setRestaurantFilter(e.target.value)}
          >
            <option value="">All restaurants</option>
            {restaurants.map((restaurant) => (
              <option key={restaurant.id} value={restaurant.id}>
                {restaurant.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex gap-4 rounded-2xl border border-border/60 bg-card p-4"
          >
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl">
              <RemoteImage src={item.image} alt={item.name} fill sizes="80px" className="object-cover" />
            </div>
            <div className="flex-1">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{item.name}</p>
                  {viewOnly && item.restaurantName && (
                    <p className="text-xs font-medium text-violet-600 dark:text-violet-300">{item.restaurantName}</p>
                  )}
                  <p className="text-sm font-medium text-violet-600 dark:text-violet-300">
                    {formatPrice(item.basePrice)}
                  </p>
                </div>
                {manageMenu && (
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" aria-label={`Edit ${item.name}`} onClick={() => openEdit(item)}>
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button size="icon" variant="ghost" aria-label={`Delete ${item.name}`} onClick={() => remove(item.id, item.name)}>
                    <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                  </Button>
                </div>
                )}
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {item.isPopular && <Badge variant="secondary">Popular</Badge>}
                {item.isFeatured && <Badge>Featured</Badge>}
                {item.stockStatus === 'out' && <Badge variant="destructive"><XCircle aria-hidden="true" />Out of stock</Badge>}
                {item.stockStatus === 'low' && (
                  <Badge className="bg-amber-100 text-amber-950 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-200"><AlertTriangle aria-hidden="true" />Low stock</Badge>
                )}
              </div>
              {!!item.recipe?.length && (
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Uses:{' '}
                  {item.recipe
                    .map((r) => `${r.quantityPerServing} ${r.unit ?? ''} ${r.ingredientName ?? ''}`)
                    .join(', ')}
                </p>
              )}
              {manageMenu ? (
              <div className="mt-2 space-y-2">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={item.isAvailable}
                    onCheckedChange={(v) => toggleAvailability(item.id, v)}
                  />
                  <span className="text-xs text-muted-foreground">
                    {item.isAvailable ? 'Available' : 'Unavailable'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={item.isFeatured}
                    onCheckedChange={(v) => toggleFeatured(item.id, v)}
                  />
                  <span className="text-xs text-muted-foreground">Landing featured</span>
                </div>
              </div>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">
                  {item.isAvailable ? 'Available' : 'Unavailable'}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}
