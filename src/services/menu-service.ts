import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { mapCategory, mapMenuItem } from '@/lib/mappers';
import type { MenuCategory, MenuItem, MenuItemRecipeLine } from '@/types';
import {
  getRecipesForMenuItems,
  setMenuItemRecipe,
  stockStatusForRecipe,
} from '@/services/inventory-recipe-service';

async function db(admin = false) {
  return admin ? createAdminClient() : await createClient();
}

async function attachRestaurantNames(items: MenuItem[]): Promise<MenuItem[]> {
  const ids = [...new Set(items.map((item) => item.restaurantId).filter((id): id is string => Boolean(id)))];
  if (!ids.length) return items;
  const supabase = await db(true);
  const { data, error } = await supabase.from('restaurants').select('id, name').in('id', ids);
  if (error || !data) return items;
  const names = new Map(data.map((restaurant) => [restaurant.id, restaurant.name as string]));
  return items.map((item) => ({
    ...item,
    restaurantName: item.restaurantId ? names.get(item.restaurantId) : undefined,
  }));
}

async function attachRecipes(
  items: MenuItem[],
  opts?: { forCustomers?: boolean },
): Promise<MenuItem[]> {
  if (!items.length) return items;
  const recipes = await getRecipesForMenuItems(items.map((i) => i.id));
  return items.map((item) => {
    const recipe = recipes.get(item.id) ?? [];
    const stockStatus = stockStatusForRecipe(recipe, 1);
    const inStock = stockStatus !== 'out';
    return {
      ...item,
      recipe,
      stockStatus,
      inStock,
      isAvailable: opts?.forCustomers ? item.isAvailable && inStock : item.isAvailable,
    };
  });
}

export async function getCategories(restaurantId?: string): Promise<MenuCategory[]> {
  const supabase = await db(true);
  let query = supabase.from('categories').select('*').order('sort_order', { ascending: true });
  if (restaurantId) query = query.eq('restaurant_id', restaurantId);
  const { data, error } = await query;
  if (error) {
    if (restaurantId && error.message.includes('restaurant_id')) return getCategories();
    throw new Error(error.message);
  }
  return (data ?? []).map(mapCategory);
}

export async function getMenuItems(filters?: {
  categoryId?: string;
  search?: string;
  popular?: boolean;
  featured?: boolean;
  availableOnly?: boolean;
  restaurantId?: string;
}): Promise<MenuItem[]> {
  const supabase = await db(true);
  let query = supabase.from('menu_items').select('*').order('name');
  if (filters?.restaurantId) query = query.eq('restaurant_id', filters.restaurantId);

  const forCustomers = filters?.availableOnly !== false;
  if (forCustomers) {
    query = query.eq('is_available', true);
  }
  if (filters?.categoryId) query = query.eq('category_id', filters.categoryId);
  if (filters?.popular) query = query.eq('is_popular', true);
  if (filters?.featured) query = query.eq('is_featured', true);

  const { data, error } = await query;
  if (error) {
    if (filters?.restaurantId && error.message.includes('restaurant_id')) {
      return getMenuItems({ ...filters, restaurantId: undefined });
    }
    throw new Error(error.message);
  }

  // Recipes (stock) and restaurant names are independent lookups: run them in parallel.
  const mapped = (data ?? []).map(mapMenuItem);
  const [withRecipes, withNames] = await Promise.all([
    attachRecipes(mapped, { forCustomers }),
    attachRestaurantNames(mapped),
  ]);
  let items = withRecipes.map((item, i) => ({ ...item, restaurantName: withNames[i].restaurantName }));

  if (forCustomers) {
    items = items.filter((i) => i.inStock !== false);
  }

  if (filters?.search) {
    const q = filters.search.toLowerCase();
    items = items.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        (i.restaurantName?.toLowerCase().includes(q) ?? false) ||
        i.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }
  return items;
}

export async function getAllMenuItems(): Promise<MenuItem[]> {
  return getMenuItems({ availableOnly: false });
}

export async function getMenuItemById(
  id: string,
  opts?: { forCustomers?: boolean },
): Promise<MenuItem | null> {
  const supabase = await db(true);
  const { data, error } = await supabase.from('menu_items').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const [enriched] = await attachRecipes([mapMenuItem(data)], {
    forCustomers: opts?.forCustomers !== false,
  });
  return enriched;
}

export type MenuItemInput = Omit<MenuItem, 'id' | 'recipe' | 'stockStatus' | 'inStock'> & {
  id?: string;
  recipe?: { ingredientId: string; quantityPerServing: number }[];
};

export async function createMenuItem(input: MenuItemInput): Promise<MenuItem> {
  const supabase = createAdminClient();
  const row = {
    category_id: input.categoryId,
    subcategory_id: input.subcategoryId ?? null,
    name: input.name,
    description: input.description,
    image: input.image,
    base_price: input.basePrice,
    sizes: input.sizes ?? [],
    addons: input.addons ?? [],
    is_available: input.isAvailable,
    is_popular: input.isPopular,
    is_featured: input.isFeatured,
    prep_time_minutes: input.prepTimeMinutes,
    tags: input.tags ?? [],
    discount_percent: input.discountPercent ?? null,
    ...(input.restaurantId ? { restaurant_id: input.restaurantId } : {}),
  };
  let { data, error } = await supabase.from('menu_items').insert(row).select('*').single();
  if (error?.message?.includes('restaurant_id')) {
    const { restaurant_id: _ignored, ...withoutRestaurant } = row;
    ({ data, error } = await supabase.from('menu_items').insert(withoutRestaurant).select('*').single());
  }
  if (error) throw new Error(error.message);

  if (input.recipe) {
    await setMenuItemRecipe(data.id, input.recipe);
  }

  return (await getMenuItemById(data.id, { forCustomers: false }))!;
}

export async function updateMenuItem(
  id: string,
  patch: Partial<MenuItem> & {
    recipe?: { ingredientId: string; quantityPerServing: number }[] | MenuItemRecipeLine[];
  },
): Promise<MenuItem> {
  const supabase = createAdminClient();
  const payload: Record<string, unknown> = {};
  if (patch.categoryId !== undefined) payload.category_id = patch.categoryId;
  if (patch.subcategoryId !== undefined) payload.subcategory_id = patch.subcategoryId;
  if (patch.name !== undefined) payload.name = patch.name;
  if (patch.description !== undefined) payload.description = patch.description;
  if (patch.image !== undefined) payload.image = patch.image;
  if (patch.basePrice !== undefined) payload.base_price = patch.basePrice;
  if (patch.sizes !== undefined) payload.sizes = patch.sizes;
  if (patch.addons !== undefined) payload.addons = patch.addons;
  if (patch.isAvailable !== undefined) payload.is_available = patch.isAvailable;
  if (patch.isPopular !== undefined) payload.is_popular = patch.isPopular;
  if (patch.isFeatured !== undefined) payload.is_featured = patch.isFeatured;
  if (patch.prepTimeMinutes !== undefined) payload.prep_time_minutes = patch.prepTimeMinutes;
  if (patch.tags !== undefined) payload.tags = patch.tags;
  if (patch.discountPercent !== undefined) payload.discount_percent = patch.discountPercent;

  if (Object.keys(payload).length) {
    const { error } = await supabase.from('menu_items').update(payload).eq('id', id);
    if (error) throw new Error(error.message);
  }

  if (patch.recipe !== undefined) {
    await setMenuItemRecipe(
      id,
      patch.recipe.map((r) => ({
        ingredientId: r.ingredientId,
        quantityPerServing: r.quantityPerServing,
      })),
    );
  }

  const item = await getMenuItemById(id, { forCustomers: false });
  if (!item) throw new Error('Menu item not found');
  return item;
}

export async function deleteMenuItem(id: string): Promise<void> {
  const supabase = createAdminClient();
  const { error } = await supabase.from('menu_items').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/** Real numbers for the home page stats band (counts only, no heavy joins). */
export async function getHomeStats(): Promise<{
  dishes: number;
  restaurants: number;
  categories: number;
  avgPrepMinutes: number;
}> {
  const supabase = createAdminClient();
  const [dishes, restaurants, categories, prep] = await Promise.all([
    supabase.from('menu_items').select('id', { count: 'exact', head: true }).eq('is_available', true),
    supabase.from('restaurants').select('id', { count: 'exact', head: true }).eq('is_active', true),
    supabase.from('categories').select('id', { count: 'exact', head: true }),
    supabase.from('menu_items').select('prep_time_minutes').eq('is_available', true),
  ]);
  const times = (prep.data ?? []).map((r) => Number(r.prep_time_minutes)).filter((n) => n > 0);
  return {
    dishes: dishes.count ?? 0,
    restaurants: restaurants.count ?? 0,
    categories: categories.count ?? 0,
    avgPrepMinutes: times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0,
  };
}
