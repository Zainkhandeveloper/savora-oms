import { NextResponse } from 'next/server';
import { adjustOrderItem, getOrderById, markOrderPaid, updateOrderStatus } from '@/services/order-service';
import { getRequestAuth } from '@/lib/api/auth';
import { orderItemAdjustmentSchema, orderStatusSchema } from '@/schemas';
import { MANAGER_PLUS, STAFF_ROLES } from '@/lib/rbac/permissions';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { id } = await ctx.params;
    const order = await getOrderById(id);
    if (!order) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (!STAFF_ROLES.includes(user.role) && order.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    return NextResponse.json({ order });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user || !STAFF_ROLES.includes(user.role) || user.role === 'superadmin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const { id } = await ctx.params;
    const body = await request.json();
    if (body?.paymentStatus === 'paid') {
      const order = await markOrderPaid(id, {
        id: user.id,
        role: user.role,
        restaurantId: user.restaurantId,
      });
      return NextResponse.json({ order });
    }
    if (body?.action === 'adjust-item') {
      if (!MANAGER_PLUS.includes(user.role)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      const parsed = orderItemAdjustmentSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
      }
      const order = await adjustOrderItem(
        id,
        parsed.data.itemId,
        parsed.data.adjustment,
        parsed.data.note,
        user.id,
      );
      return NextResponse.json({ order });
    }
    const parsed = orderStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }
    const order = await updateOrderStatus(
      id,
      parsed.data.status,
      parsed.data.note,
      user.id,
      user.role,
    );
    return NextResponse.json({ order });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
