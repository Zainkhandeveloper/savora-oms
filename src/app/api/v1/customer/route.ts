import {
  getUserAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  getFavoriteIds,
  toggleFavorite,
  getOrders,
} from '@/services/order-service';
import { updateProfile } from '@/services/user-service';
import { getRequestAuth } from '@/lib/api/auth';
import { apiOk, apiError } from '@/lib/api/response';
import { addressSchema } from '@/schemas';

export async function GET(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user) return apiError('Unauthorized', 401);
    const { searchParams } = new URL(request.url);
    const resource = searchParams.get('resource') ?? 'profile';

    if (resource === 'addresses') {
      const addresses = await getUserAddresses(user.id);
      return apiOk({ addresses });
    }
    if (resource === 'favorites') {
      const favoriteIds = await getFavoriteIds(user.id);
      return apiOk({ favoriteIds });
    }
    if (resource === 'orders') {
      const orders = await getOrders({ userId: user.id });
      return apiOk({ orders });
    }
    return apiOk({ user });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user) return apiError('Unauthorized', 401);
    const body = await request.json();

    if (body.action === 'address') {
      const parsed = addressSchema.safeParse(body);
      if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? 'Invalid', 400);
      const address = await createAddress(user.id, parsed.data);
      return apiOk({ address }, { status: 201 });
    }
    if (body.action === 'favorite') {
      const favoriteIds = await toggleFavorite(user.id, body.menuItemId);
      return apiOk({ favoriteIds });
    }
    return apiError('Unknown action', 400);
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user) return apiError('Unauthorized', 401);
    const body = await request.json();
    if (body.action === 'address') {
      if (!body.id) return apiError('id required', 400);
      const raw = { ...body };
      delete raw.action;
      delete raw.id;
      const parsed = addressSchema.safeParse(raw);
      if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? 'Invalid', 400);
      const address = await updateAddress(user.id, body.id, parsed.data);
      return apiOk({ address });
    }
    await updateProfile(user.id, {
      firstName: body.firstName,
      lastName: body.lastName,
      phone: body.phone,
    });
    return apiOk({ success: true });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}

export async function DELETE(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user) return apiError('Unauthorized', 401);
    const { searchParams } = new URL(request.url);
    const addressId = searchParams.get('addressId');
    if (!addressId) return apiError('addressId required', 400);
    await deleteAddress(user.id, addressId);
    return apiOk({ success: true });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}
