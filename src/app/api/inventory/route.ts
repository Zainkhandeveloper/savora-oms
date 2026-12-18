import { NextResponse } from 'next/server';
import { getIngredients, createIngredient } from '@/services/order-service';
import { getRequestAuth } from '@/lib/api/auth';
import { can } from '@/lib/rbac/permissions';
import { ingredientSchema } from '@/schemas';

export async function GET(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!can(user?.role, 'inventory:read')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const ingredients = await getIngredients(
      user && user.role !== 'superadmin' ? user.restaurantId : undefined,
    );
    return NextResponse.json({ ingredients });
  } catch (e) {
    return NextResponse.json({ ingredients: [], error: e instanceof Error ? e.message : 'Failed' });
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!can(user?.role, 'inventory:manage')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    const body = await request.json();
    const parsed = ingredientSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    }
    const ingredient = await createIngredient(parsed.data, user?.restaurantId);
    return NextResponse.json({ ingredient }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
