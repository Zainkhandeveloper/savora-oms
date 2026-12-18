import { createAdminClient } from '@/lib/supabase/admin';
import type { Ingredient, MenuItemRecipeLine } from '@/types';
import { mapIngredient } from '@/lib/mappers';
import { unitKindFor } from '@/lib/inventory-units';

export type StockStatus = 'ok' | 'low' | 'out';

export async function getRecipesForMenuItems(
  menuItemIds: string[],
): Promise<Map<string, MenuItemRecipeLine[]>> {
  const map = new Map<string, MenuItemRecipeLine[]>();
  if (!menuItemIds.length) return map;

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('menu_item_ingredients')
    .select('menu_item_id, ingredient_id, quantity_per_serving, ingredients(id, name, unit, quantity, min_stock)')
    .in('menu_item_id', menuItemIds);

  if (error) {
    // Table may not exist yet — treat as no recipes
    if (error.message.toLowerCase().includes('menu_item_ingredients')) return map;
    throw new Error(error.message);
  }

  for (const row of data ?? []) {
    const raw = row.ingredients as
      | { id: string; name: string; unit: string; quantity: number; min_stock: number }
      | { id: string; name: string; unit: string; quantity: number; min_stock: number }[]
      | null;
    const ing = Array.isArray(raw) ? raw[0] : raw;
    const line: MenuItemRecipeLine = {
      ingredientId: row.ingredient_id,
      quantityPerServing: Number(row.quantity_per_serving),
      ingredientName: ing?.name,
      unit: ing?.unit,
      stockOnHand: ing ? Number(ing.quantity) : undefined,
      minStock: ing ? Number(ing.min_stock) : undefined,
    };
    const list = map.get(row.menu_item_id) ?? [];
    list.push(line);
    map.set(row.menu_item_id, list);
  }
  return map;
}

export async function getRecipeForMenuItem(menuItemId: string): Promise<MenuItemRecipeLine[]> {
  const map = await getRecipesForMenuItems([menuItemId]);
  return map.get(menuItemId) ?? [];
}

export async function setMenuItemRecipe(
  menuItemId: string,
  lines: { ingredientId: string; quantityPerServing: number }[],
): Promise<MenuItemRecipeLine[]> {
  const supabase = createAdminClient();
  const cleaned = lines
    .filter((l) => l.ingredientId && l.quantityPerServing > 0)
    .map((l) => ({
      menu_item_id: menuItemId,
      ingredient_id: l.ingredientId,
      quantity_per_serving: l.quantityPerServing,
    }));

  const { error: delError } = await supabase
    .from('menu_item_ingredients')
    .delete()
    .eq('menu_item_id', menuItemId);
  if (delError) {
    if (delError.message.toLowerCase().includes('menu_item_ingredients')) {
      throw new Error(
        'Recipe tables missing. Run supabase/migrations/0006_menu_recipes.sql in the Supabase SQL Editor, then try again.',
      );
    }
    throw new Error(delError.message);
  }

  if (cleaned.length) {
    const { error } = await supabase.from('menu_item_ingredients').insert(cleaned);
    if (error) throw new Error(error.message);
  }

  return getRecipeForMenuItem(menuItemId);
}

/** Required ingredient amounts for a set of order lines */
export function aggregateRecipeNeeds(
  lines: { menuItemId: string; quantity: number }[],
  recipes: Map<string, MenuItemRecipeLine[]>,
): Map<string, { quantity: number; name?: string; unit?: string }> {
  const needs = new Map<string, { quantity: number; name?: string; unit?: string }>();
  for (const line of lines) {
    const recipe = recipes.get(line.menuItemId) ?? [];
    for (const r of recipe) {
      const add = r.quantityPerServing * line.quantity;
      const prev = needs.get(r.ingredientId);
      needs.set(r.ingredientId, {
        quantity: (prev?.quantity ?? 0) + add,
        name: r.ingredientName,
        unit: r.unit,
      });
    }
  }
  return needs;
}

export function stockStatusForRecipe(recipe: MenuItemRecipeLine[], servings = 1): StockStatus {
  if (!recipe.length) return 'ok';
  let low = false;
  for (const r of recipe) {
    const onHand = r.stockOnHand ?? 0;
    const need = r.quantityPerServing * servings;
    if (onHand < need) return 'out';
    const min = r.minStock ?? 0;
    if (onHand - need < min || onHand <= min) low = true;
  }
  return low ? 'low' : 'ok';
}

export async function assertStockForCart(
  cart: { menuItemId: string; quantity: number }[],
): Promise<void> {
  const ids = [...new Set(cart.map((c) => c.menuItemId))];
  const recipes = await getRecipesForMenuItems(ids);
  const needs = aggregateRecipeNeeds(cart, recipes);
  if (!needs.size) return;

  const supabase = createAdminClient();
  const { data: ingredients, error } = await supabase
    .from('ingredients')
    .select('id, name, unit, quantity')
    .in('id', [...needs.keys()]);
  if (error) throw new Error(error.message);

  const byId = new Map((ingredients ?? []).map((i) => [i.id, i]));
  const shortages: string[] = [];
  for (const [id, need] of needs) {
    const ing = byId.get(id);
    if (!ing || Number(ing.quantity) < need.quantity) {
      const name = ing?.name ?? need.name ?? 'ingredient';
      const unit = ing?.unit ?? need.unit ?? '';
      const have = ing ? Number(ing.quantity) : 0;
      shortages.push(`${name}: need ${need.quantity}${unit ? ` ${unit}` : ''}, have ${have}`);
    }
  }
  if (shortages.length) {
    throw new Error(`Insufficient stock — ${shortages.join('; ')}`);
  }
}

export async function deductInventoryForOrder(orderId: string): Promise<void> {
  const supabase = createAdminClient();
  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .select('id, inventory_deducted')
    .eq('id', orderId)
    .maybeSingle();
  if (orderErr?.message?.includes('inventory_deducted')) {
    throw new Error(
      'Run supabase/migrations/0006_menu_recipes.sql in Supabase SQL Editor to enable inventory deduction.',
    );
  }
  if (!order || order.inventory_deducted) return;

  const { data: items } = await supabase
    .from('order_items')
    .select('menu_item_id, quantity')
    .eq('order_id', orderId);

  const cart = (items ?? [])
    .filter((i) => i.menu_item_id)
    .map((i) => ({ menuItemId: i.menu_item_id as string, quantity: i.quantity }));

  if (!cart.length) {
    await supabase.from('orders').update({ inventory_deducted: true }).eq('id', orderId);
    return;
  }

  await assertStockForCart(cart);

  const recipes = await getRecipesForMenuItems([...new Set(cart.map((c) => c.menuItemId))]);
  const needs = aggregateRecipeNeeds(cart, recipes);

  for (const [ingredientId, need] of needs) {
    const { data: ing, error } = await supabase
      .from('ingredients')
      .select('id, quantity')
      .eq('id', ingredientId)
      .single();
    if (error || !ing) throw new Error(error?.message ?? 'Ingredient missing');
    const next = Math.max(0, Number(ing.quantity) - need.quantity);
    const { error: upErr } = await supabase
      .from('ingredients')
      .update({ quantity: next, updated_at: new Date().toISOString() })
      .eq('id', ingredientId);
    if (upErr) throw new Error(upErr.message);
  }

  await supabase.from('orders').update({ inventory_deducted: true }).eq('id', orderId);
}

export async function restoreInventoryForOrder(orderId: string): Promise<void> {
  const supabase = createAdminClient();
  const { data: order } = await supabase
    .from('orders')
    .select('id, inventory_deducted')
    .eq('id', orderId)
    .maybeSingle();
  if (!order?.inventory_deducted) return;

  const { data: items } = await supabase
    .from('order_items')
    .select('menu_item_id, quantity')
    .eq('order_id', orderId);

  const cart = (items ?? [])
    .filter((i) => i.menu_item_id)
    .map((i) => ({ menuItemId: i.menu_item_id as string, quantity: i.quantity }));

  const recipes = await getRecipesForMenuItems([...new Set(cart.map((c) => c.menuItemId))]);
  const needs = aggregateRecipeNeeds(cart, recipes);

  for (const [ingredientId, need] of needs) {
    const { data: ing } = await supabase
      .from('ingredients')
      .select('id, quantity')
      .eq('id', ingredientId)
      .single();
    if (!ing) continue;
    await supabase
      .from('ingredients')
      .update({
        quantity: Number(ing.quantity) + need.quantity,
        updated_at: new Date().toISOString(),
      })
      .eq('id', ingredientId);
  }

  await supabase.from('orders').update({ inventory_deducted: false }).eq('id', orderId);
}

export function enrichIngredient(ing: Ingredient): Ingredient & { unitKind: string; isLow: boolean; isOut: boolean } {
  return {
    ...ing,
    unitKind: unitKindFor(ing.unit),
    isLow: ing.quantity > 0 && ing.quantity <= ing.minStock,
    isOut: ing.quantity <= 0,
  };
}

export async function getLowStockIngredients(): Promise<Ingredient[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase.from('ingredients').select('*').order('name');
  if (error) throw new Error(error.message);
  return (data ?? [])
    .map(mapIngredient)
    .filter((i) => i.quantity <= i.minStock);
}
