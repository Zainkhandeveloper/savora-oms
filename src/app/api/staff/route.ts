import { NextResponse } from 'next/server';
import { getStaffPerformance } from '@/services/order-service';
import { getRequestAuth } from '@/lib/api/auth';
import { can } from '@/lib/rbac/permissions';

export async function GET(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!can(user?.role, 'staff:read')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const staff = await getStaffPerformance();
    return NextResponse.json({ staff });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
