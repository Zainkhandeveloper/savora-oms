import { revalidatePath } from 'next/cache';
import { getMenuItems, getCategories, createMenuItem } from '@/services/menu-service';
import { getRequestAuth } from '@/lib/api/auth';
import { apiOk, apiError } from '@/lib/api/response';
import { requirePermission } from '@/lib/rbac/guards';
import { menuItemSchema } from '@/schemas';

export async function GET(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const { searchParams } = new URL(request.url);
    const includeCategories = searchParams.get('categories') === '1';
    const requested = searchParams.get('restaurantId') ?? undefined;
    const restaurantId =
      user && user.role !== 'customer' && user.role !== 'superadmin' ? user.restaurantId : requested;
    const [items, categories] = await Promise.all([
      getMenuItems({
        categoryId: searchParams.get('categoryId') ?? undefined,
        search: searchParams.get('search') ?? undefined,
        popular: searchParams.get('popular') === '1',
        featured: searchParams.get('featured') === '1',
        availableOnly: searchParams.get('all') !== '1',
        restaurantId,
      }),
      includeCategories ? getCategories(restaurantId) : Promise.resolve(null),
    ]);
    return categories ? apiOk({ items, categories }) : apiOk({ items });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const denied = requirePermission(user?.role, 'menu:manage');
    if (denied) return denied;

    const body = await request.json();
    const parsed = menuItemSchema.safeParse(body);
    if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? 'Invalid', 400);

    const item = await createMenuItem({
      ...parsed.data,
      restaurantId: user?.restaurantId,
      sizes: body.sizes ?? [],
      addons: body.addons ?? [],
      recipe: body.recipe,
    });
    revalidatePath('/');
    return apiOk({ item }, { status: 201 });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}
