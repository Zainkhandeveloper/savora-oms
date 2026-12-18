import {
  getIngredients,
  createIngredient,
  updateIngredient,
  deleteIngredient,
} from '@/services/order-service';
import { getRequestAuth } from '@/lib/api/auth';
import { apiOk, apiError } from '@/lib/api/response';
import { requirePermission } from '@/lib/rbac/guards';
import { ingredientSchema } from '@/schemas';

export async function GET(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const denied = requirePermission(user?.role, 'inventory:read');
    if (denied) return denied;
    const ingredients = await getIngredients(
      user && user.role !== 'superadmin' ? user.restaurantId : undefined,
    );
    return apiOk({ ingredients });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const denied = requirePermission(user?.role, 'inventory:manage');
    if (denied) return denied;
    const body = await request.json();
    const parsed = ingredientSchema.safeParse(body);
    if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? 'Invalid', 400);
    const ingredient = await createIngredient(parsed.data, user?.restaurantId);
    return apiOk({ ingredient }, { status: 201 });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const denied = requirePermission(user?.role, 'inventory:manage');
    if (denied) return denied;
    const body = await request.json();
    if (!body.id) return apiError('id required', 400);
    const ingredient = await updateIngredient(body.id, body);
    return apiOk({ ingredient });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}

export async function DELETE(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const denied = requirePermission(user?.role, 'inventory:manage');
    if (denied) return denied;
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return apiError('id required', 400);
    await deleteIngredient(id);
    return apiOk({ success: true });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}
