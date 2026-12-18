import { createOrder, getOrders } from '@/services/order-service';
import { getRequestAuth } from '@/lib/api/auth';
import { apiOk, apiError } from '@/lib/api/response';
import { checkoutSchema } from '@/schemas';
import type { OrderStatus } from '@/types';
import { STAFF_ROLES } from '@/lib/rbac/permissions';

export async function GET(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user) return apiError('Unauthorized', 401);

    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get('status');
    const statuses = statusParam
      ? (statusParam.split(',') as OrderStatus[])
      : undefined;

    const isStaff = STAFF_ROLES.includes(user.role);
    const orders = await getOrders({
      userId: isStaff ? undefined : user.id,
      restaurantId: isStaff && user.role !== 'superadmin' ? user.restaurantId : undefined,
      status: statuses,
      limit: searchParams.get('limit') ? Number(searchParams.get('limit')) : undefined,
    });
    return apiOk({ orders });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? 'Invalid', 400);

    const order = await createOrder(parsed.data, user?.id);
    return apiOk({ order }, { status: 201 });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}
