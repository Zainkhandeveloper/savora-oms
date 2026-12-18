import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { updateMenuItem, deleteMenuItem } from '@/services/menu-service';
import { getRequestAuth } from '@/lib/api/auth';
import { can } from '@/lib/rbac/permissions';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, ctx: Ctx) {
  try {
    const { user } = await getRequestAuth(request);
    if (!can(user?.role, 'menu:manage')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const { id } = await ctx.params;
    const body = await request.json();
    const item = await updateMenuItem(id, body);
    revalidatePath('/');
    return NextResponse.json({ item });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}

export async function DELETE(request: Request, ctx: Ctx) {
  try {
    const { user } = await getRequestAuth(request);
    if (!can(user?.role, 'menu:manage')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const { id } = await ctx.params;
    await deleteMenuItem(id);
    revalidatePath('/');
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
