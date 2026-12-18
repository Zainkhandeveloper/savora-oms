import { adjustOrderItem, getOrderById, markOrderPaid, updateOrderStatus } from '@/services/order-service';
import { getRequestAuth } from '@/lib/api/auth';
import { apiOk, apiError } from '@/lib/api/response';
import { orderItemAdjustmentSchema, orderStatusSchema } from '@/schemas';
import { MANAGER_PLUS, STAFF_ROLES } from '@/lib/rbac/permissions';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user) return apiError('Unauthorized', 401);
    const { id } = await ctx.params;
    const order = await getOrderById(id);
    if (!order) return apiError('Not found', 404);
    if (!STAFF_ROLES.includes(user.role) && order.userId !== user.id) {
      return apiError('Forbidden', 403);
    }
    return apiOk({ order });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user || !STAFF_ROLES.includes(user.role) || user.role === 'superadmin') {
      return apiError('Forbidden', 403);
    }
    const { id } = await ctx.params;
    const body = await request.json();
    if (body?.paymentStatus === 'paid') {
      const order = await markOrderPaid(id, {
        id: user.id,
        role: user.role,
        restaurantId: user.restaurantId,
      });
      return apiOk({ order });
    }
    if (body?.action === 'adjust-item') {
      if (!MANAGER_PLUS.includes(user.role)) return apiError('Forbidden', 403);
      const parsed = orderItemAdjustmentSchema.safeParse(body);
      if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? 'Invalid', 400);
      const order = await adjustOrderItem(
        id,
        parsed.data.itemId,
        parsed.data.adjustment,
        parsed.data.note,
        user.id,
      );
      return apiOk({ order });
    }
    const parsed = orderStatusSchema.safeParse(body);
    if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? 'Invalid', 400);
    const order = await updateOrderStatus(id, parsed.data.status, parsed.data.note, user.id, user.role);
    return apiOk({ order });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}
