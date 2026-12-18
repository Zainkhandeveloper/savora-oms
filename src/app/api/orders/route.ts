import { NextResponse } from 'next/server';
import { createOrder, getOrders } from '@/services/order-service';
import { getRequestAuth } from '@/lib/api/auth';
import { checkoutSchema } from '@/schemas';
import { STAFF_ROLES } from '@/lib/rbac/permissions';
import type { OrderStatus } from '@/types';

export async function GET(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get('status');
    const statuses = statusParam ? (statusParam.split(',') as OrderStatus[]) : undefined;
    const isStaff = STAFF_ROLES.includes(user.role);

    const orders = await getOrders({
      userId: isStaff ? undefined : user.id,
      restaurantId:
        isStaff && user.role !== 'superadmin'
          ? user.restaurantId
          : user.role === 'superadmin'
            ? searchParams.get('restaurantId') ?? undefined
            : undefined,
      status: statuses,
      limit: searchParams.get('limit') ? Number(searchParams.get('limit')) : undefined,
    });
    return NextResponse.json({ orders });
  } catch (e) {
    return NextResponse.json({ orders: [], error: e instanceof Error ? e.message : 'Failed' });
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }
    const order = await createOrder(parsed.data, user?.id);
    return NextResponse.json({ order }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
