import { NextResponse } from 'next/server';
import {
  getUserAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  getFavoriteIds,
  toggleFavorite,
  validateCoupon,
} from '@/services/order-service';
import { updateProfile } from '@/services/user-service';
import { getRequestAuth } from '@/lib/api/auth';
import { addressSchema } from '@/schemas';

export async function GET(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    if (action === 'addresses') {
      return NextResponse.json({ addresses: await getUserAddresses(user.id) });
    }
    if (action === 'favorites') {
      return NextResponse.json({ favoriteIds: await getFavoriteIds(user.id) });
    }
    return NextResponse.json({ user });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const body = await request.json();

    if (body.action === 'validate-coupon') {
      const coupon = await validateCoupon(body.code, body.subtotal ?? 0);
      return NextResponse.json({ valid: Boolean(coupon), coupon });
    }
    if (body.action === 'favorite') {
      const favoriteIds = await toggleFavorite(user.id, body.menuItemId);
      return NextResponse.json({ favoriteIds });
    }
    if (
      body.action === 'address' ||
      body.action === 'add-address' ||
      body.label ||
      body.data
    ) {
      const raw = body.data && typeof body.data === 'object' ? { ...body.data } : { ...body };
      delete raw.action;
      delete raw.data;
      const parsed = addressSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
      }
      const address = await createAddress(user.id, parsed.data);
      return NextResponse.json({ address }, { status: 201 });
    }
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const body = await request.json();
    if (body.action === 'address') {
      if (!body.id) return NextResponse.json({ error: 'id required' }, { status: 400 });
      const raw = { ...body };
      delete raw.action;
      delete raw.id;
      const parsed = addressSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
      }
      const address = await updateAddress(user.id, body.id, parsed.data);
      return NextResponse.json({ address });
    }
    await updateProfile(user.id, {
      firstName: body.firstName,
      lastName: body.lastName,
      phone: body.phone,
    });
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const addressId = searchParams.get('addressId');
    if (!addressId) return NextResponse.json({ error: 'addressId required' }, { status: 400 });
    await deleteAddress(user.id, addressId);
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
