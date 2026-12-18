import { NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/api/auth';
import { createRestaurant, listRestaurants, updateRestaurant } from '@/services/restaurant-service';

export async function GET(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const includeInactive = user?.role === 'superadmin';
    const restaurants = await listRestaurants(includeInactive);
    return NextResponse.json({ restaurants });
  } catch (e) {
    return NextResponse.json({
      restaurants: [],
      error: e instanceof Error ? e.message : 'Failed to load restaurants',
    });
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (user?.role !== 'superadmin') {
      return NextResponse.json({ error: 'Only a superadmin can add restaurants' }, { status: 403 });
    }
    const body = await request.json();
    if (!body.name || String(body.name).trim().length < 2) {
      return NextResponse.json({ error: 'Restaurant name is required' }, { status: 400 });
    }
    const restaurant = await createRestaurant(body);
    return NextResponse.json({ restaurant }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (user?.role !== 'superadmin') {
      return NextResponse.json({ error: 'Only a superadmin can update restaurants' }, { status: 403 });
    }
    const body = await request.json();
    if (!body.id) return NextResponse.json({ error: 'id required' }, { status: 400 });
    const restaurant = await updateRestaurant(body.id, body);
    return NextResponse.json({ restaurant });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
