import { NextResponse } from 'next/server';
import { updateIngredient, deleteIngredient } from '@/services/order-service';
import { getRequestAuth } from '@/lib/api/auth';
import { can } from '@/lib/rbac/permissions';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, ctx: Ctx) {
  try {
    const { user } = await getRequestAuth(request);
    if (!can(user?.role, 'inventory:manage')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const { id } = await ctx.params;
    const body = await request.json();
    const ingredient = await updateIngredient(id, body);
    return NextResponse.json({ ingredient });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}

export async function DELETE(request: Request, ctx: Ctx) {
  try {
    const { user } = await getRequestAuth(request);
    if (!can(user?.role, 'inventory:manage')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const { id } = await ctx.params;
    await deleteIngredient(id);
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
