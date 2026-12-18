import { revalidatePath } from 'next/cache';
import { getMenuItemById, updateMenuItem, deleteMenuItem } from '@/services/menu-service';
import { getRequestAuth } from '@/lib/api/auth';
import { apiOk, apiError } from '@/lib/api/response';
import { requirePermission } from '@/lib/rbac/guards';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  try {
    const { id } = await ctx.params;
    const item = await getMenuItemById(id);
    if (!item) return apiError('Not found', 404);
    return apiOk({ item });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  try {
    const { user } = await getRequestAuth(request);
    const denied = requirePermission(user?.role, 'menu:manage');
    if (denied) return denied;
    const { id } = await ctx.params;
    const body = await request.json();
    const item = await updateMenuItem(id, body);
    revalidatePath('/');
    return apiOk({ item });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}

export async function DELETE(request: Request, ctx: Ctx) {
  try {
    const { user } = await getRequestAuth(request);
    const denied = requirePermission(user?.role, 'menu:manage');
    if (denied) return denied;
    const { id } = await ctx.params;
    await deleteMenuItem(id);
    revalidatePath('/');
    return apiOk({ success: true });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}
