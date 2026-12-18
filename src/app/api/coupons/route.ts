import { NextResponse } from 'next/server';
import { getCoupons, createCoupon } from '@/services/order-service';
import { getRequestAuth } from '@/lib/api/auth';
import { can } from '@/lib/rbac/permissions';
import { couponSchema } from '@/schemas';

export async function GET() {
  try {
    const coupons = await getCoupons();
    return NextResponse.json({ coupons });
  } catch (e) {
    return NextResponse.json({ coupons: [], error: e instanceof Error ? e.message : 'Failed' });
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!can(user?.role, 'coupons:manage')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const body = await request.json();
    const parsed = couponSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }
    const coupon = await createCoupon({ ...parsed.data, usedCount: 0 } as never);
    return NextResponse.json({ coupon }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
