import { listUsers, updateUserRole, deleteUser, createStaffUser } from '@/services/user-service';
import { getRequestAuth } from '@/lib/api/auth';
import { apiOk, apiError } from '@/lib/api/response';
import { canManageUsers } from '@/lib/rbac/permissions';
import { requirePermission } from '@/lib/rbac/guards';
import type { UserRole } from '@/types';

export async function GET(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const denied = requirePermission(user?.role, 'users:manage');
    if (denied) return denied;
    if (!canManageUsers(user!.role)) return apiError('Forbidden', 403);
    const users = await listUsers(user!.role, user!.restaurantId);
    return apiOk({ users });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const denied = requirePermission(user?.role, 'users:manage');
    if (denied) return denied;
    if (!canManageUsers(user!.role)) return apiError('Forbidden', 403);
    const body = await request.json();
    const created = await createStaffUser({
      email: body.email,
      password: body.password ?? 'Demo1234!',
      firstName: body.firstName,
      lastName: body.lastName,
      role: body.role as UserRole,
      phone: body.phone,
      actorRole: user!.role,
      restaurantId: body.restaurantId,
      actorRestaurantId: user!.restaurantId,
    });
    return apiOk({ userId: created.id }, { status: 201 });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const denied = requirePermission(user?.role, 'users:manage');
    if (denied) return denied;
    if (!canManageUsers(user!.role)) return apiError('Forbidden', 403);
    const body = await request.json();
    const updated = await updateUserRole(
      user!.role,
      body.userId,
      body.role as UserRole,
      user!.id,
    );
    return apiOk({ user: updated });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}

export async function DELETE(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const denied = requirePermission(user?.role, 'users:manage');
    if (denied) return denied;
    if (!canManageUsers(user!.role)) return apiError('Forbidden', 403);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return apiError('id required', 400);
    await deleteUser(user!.role, id, user!.id);
    return apiOk({ success: true });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}
