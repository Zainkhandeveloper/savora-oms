import { createAdminClient } from '@/lib/supabase/admin';
import type { Restaurant } from '@/types';

function slugify(name: string) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'restaurant';
}

function mapRestaurant(row: {
  id: string;
  name: string;
  slug: string;
  description: string;
  cuisine: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  image: string;
  is_active: boolean;
  max_preparing_orders: number;
  created_at: string;
}): Restaurant {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    cuisine: row.cuisine,
    phone: row.phone,
    email: row.email,
    address: row.address,
    city: row.city,
    image: row.image,
    isActive: row.is_active,
    maxPreparingOrders: row.max_preparing_orders,
    createdAt: row.created_at,
  };
}

export function restaurantSetupMessage(message: string) {
  if (message.toLowerCase().includes('restaurants')) {
    return 'Restaurants are not set up yet. Run supabase/migrations/0009_restaurants.sql in the Supabase SQL editor, then try again.';
  }
  return message;
}

export async function listRestaurants(includeInactive = false): Promise<Restaurant[]> {
  const supabase = createAdminClient();
  let query = supabase.from('restaurants').select('*').order('name');
  if (!includeInactive) query = query.eq('is_active', true);
  const { data, error } = await query;
  if (error) throw new Error(restaurantSetupMessage(error.message));
  return (data ?? []).map(mapRestaurant);
}

export async function createRestaurant(input: {
  name: string;
  description?: string;
  cuisine?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
}): Promise<Restaurant> {
  const supabase = createAdminClient();
  const slugBase = slugify(input.name);
  let slug = slugBase;
  for (let n = 2; n < 20; n += 1) {
    const { data: existing } = await supabase.from('restaurants').select('id').eq('slug', slug).maybeSingle();
    if (!existing) break;
    slug = `${slugBase}-${n}`;
  }
  const { data, error } = await supabase
    .from('restaurants')
    .insert({
      name: input.name.trim(),
      slug,
      description: input.description?.trim() ?? '',
      cuisine: input.cuisine?.trim() ?? '',
      phone: input.phone?.trim() ?? '',
      email: input.email?.trim() ?? '',
      address: input.address?.trim() ?? '',
      city: input.city?.trim() ?? '',
    })
    .select('*')
    .single();
  if (error) throw new Error(restaurantSetupMessage(error.message));
  return mapRestaurant(data);
}

export async function updateRestaurant(
  id: string,
  patch: Partial<{
    name: string;
    description: string;
    cuisine: string;
    phone: string;
    email: string;
    address: string;
    city: string;
    isActive: boolean;
  }>,
): Promise<Restaurant> {
  const supabase = createAdminClient();
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.name !== undefined) payload.name = patch.name.trim();
  if (patch.description !== undefined) payload.description = patch.description;
  if (patch.cuisine !== undefined) payload.cuisine = patch.cuisine;
  if (patch.phone !== undefined) payload.phone = patch.phone;
  if (patch.email !== undefined) payload.email = patch.email;
  if (patch.address !== undefined) payload.address = patch.address;
  if (patch.city !== undefined) payload.city = patch.city;
  if (patch.isActive !== undefined) payload.is_active = patch.isActive;
  const { data, error } = await supabase.from('restaurants').update(payload).eq('id', id).select('*').single();
  if (error) throw new Error(restaurantSetupMessage(error.message));
  return mapRestaurant(data);
}
