import {
  getCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  validateCoupon,
  getAnalytics,
  getSettings,
  updateSettings,
  getTables,
  updateTable,
  createContactMessage,
} from '@/services/order-service';
import { getRequestAuth } from '@/lib/api/auth';
import { apiOk, apiError } from '@/lib/api/response';
import { requirePermission } from '@/lib/rbac/guards';
import { couponSchema } from '@/schemas';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const resource = searchParams.get('resource');

    if (resource === 'settings') {
      const settings = await getSettings();
      return apiOk({ settings });
    }
    if (resource === 'coupons') {
      const coupons = await getCoupons();
      return apiOk({ coupons });
    }
    if (resource === 'analytics') {
      const { user } = await getRequestAuth(request);
      const denied = requirePermission(user?.role, 'analytics:read');
      if (denied) return denied;
      const analytics = await getAnalytics();
      return apiOk({ analytics });
    }
    if (resource === 'tables') {
      const { user } = await getRequestAuth(request);
      const denied = requirePermission(user?.role, 'tables:manage');
      if (denied) return denied;
      const tables = await getTables();
      return apiOk({ tables });
    }
    if (resource === 'validate-coupon') {
      const code = searchParams.get('code') ?? '';
      const subtotal = Number(searchParams.get('subtotal') ?? 0);
      const coupon = await validateCoupon(code, subtotal);
      return apiOk({ valid: Boolean(coupon), coupon });
    }
    return apiError('Unknown resource', 400);
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (body.action === 'contact') {
      await createContactMessage({
        name: body.name,
        email: body.email,
        subject: body.subject,
        message: body.message,
      });
      return apiOk({ success: true }, { status: 201 });
    }

    const { user } = await getRequestAuth(request);

    if (body.action === 'coupon') {
      const denied = requirePermission(user?.role, 'coupons:manage');
      if (denied) return denied;
      const parsed = couponSchema.safeParse(body);
      if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? 'Invalid', 400);
      const coupon = await createCoupon({ ...parsed.data, usedCount: 0 } as never);
      return apiOk({ coupon }, { status: 201 });
    }

    return apiError('Unknown action', 400);
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const body = await request.json();

    if (body.action === 'settings') {
      const denied = requirePermission(user?.role, 'settings:manage');
      if (denied) return denied;
      const settings = await updateSettings(body);
      return apiOk({ settings });
    }
    if (body.action === 'coupon') {
      const denied = requirePermission(user?.role, 'coupons:manage');
      if (denied) return denied;
      const coupon = await updateCoupon(body.id, body);
      return apiOk({ coupon });
    }
    if (body.action === 'table') {
      const denied = requirePermission(user?.role, 'tables:manage');
      if (denied) return denied;
      const table = await updateTable(body.id, body);
      return apiOk({ table });
    }
    return apiError('Unknown action', 400);
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}

export async function DELETE(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const denied = requirePermission(user?.role, 'coupons:manage');
    if (denied) return denied;
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return apiError('id required', 400);
    await deleteCoupon(id);
    return apiOk({ success: true });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}
