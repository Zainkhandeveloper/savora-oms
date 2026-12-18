import { NextResponse } from 'next/server';
import { listUsers, updateUserRole, deleteUser } from '@/services/user-service';
import { getRequestAuth } from '@/lib/api/auth';
import { can, canManageUsers } from '@/lib/rbac/permissions';
import type { UserRole } from '@/types';

export async function GET(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user || !canManageUsers(user.role) || !can(user.role, 'users:manage')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const users = await listUsers(user.role, user.restaurantId);
    return NextResponse.json({ users });
  } catch (e) {
    return NextResponse.json({ users: [], error: e instanceof Error ? e.message : 'Failed' });
  }
}

export async function PATCH(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user || !canManageUsers(user.role) || !can(user.role, 'users:manage')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const body = await request.json();
    const updated = await updateUserRole(
      user.role,
      body.userId ?? body.id,
      body.role as UserRole,
      user.id,
    );
    return NextResponse.json({ user: updated });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user || !canManageUsers(user.role) || !can(user.role, 'users:manage')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
    await deleteUser(user.role, id, user.id);
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
