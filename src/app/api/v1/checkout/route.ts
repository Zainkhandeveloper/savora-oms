import { getStripe } from '@/lib/stripe';
import { getRequestAuth } from '@/lib/api/auth';
import { apiOk, apiError } from '@/lib/api/response';
import { createOrder, validateCoupon, getSettings } from '@/services/order-service';
import { getMenuItemById } from '@/services/menu-service';
import { checkoutSchema } from '@/schemas';
import type { CartItemSelection } from '@/types';

export async function POST(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const body = await request.json();

    // Intent-only mode for Stripe Elements
    if (body.action === 'create-payment-intent') {
      const amount = Number(body.amount);
      if (!amount || amount < 50) return apiError('Invalid amount', 400);
      const stripe = getStripe();
      if (!stripe) return apiError('Stripe is not configured', 503);
      const intent = await stripe.paymentIntents.create({
        amount,
        currency: 'pkr',
        automatic_payment_methods: { enabled: true },
        metadata: { userId: user?.id ?? 'guest' },
      });
      return apiOk({ clientSecret: intent.client_secret, paymentIntentId: intent.id });
    }

    if (body.action === 'quote') {
      const items = (body.items ?? []) as CartItemSelection[];
      const settings = await getSettings();
      let subtotal = 0;
      for (const sel of items) {
        const menuItem = await getMenuItemById(sel.menuItemId);
        if (!menuItem) continue;
        const size = menuItem.sizes.find((s) => s.id === sel.sizeId);
        const addons = menuItem.addons.filter((a) => sel.addonIds?.includes(a.id));
        let unit =
          menuItem.basePrice + (size?.priceModifier ?? 0) + addons.reduce((s, a) => s + a.price, 0);
        if (menuItem.discountPercent) unit = Math.round(unit * (1 - menuItem.discountPercent / 100));
        subtotal += unit * sel.quantity;
      }
      let discount = 0;
      if (body.couponCode) {
        const coupon = await validateCoupon(body.couponCode, subtotal);
        if (coupon) {
          discount =
            coupon.discountType === 'percentage'
              ? Math.round(subtotal * (coupon.discountValue / 100))
              : Math.min(coupon.discountValue, subtotal);
        }
      }
      const taxable = Math.max(0, subtotal - discount);
      const tax = Math.round(taxable * settings.taxRate);
      const deliveryFee =
        body.type === 'delivery'
          ? taxable >= settings.freeDeliveryThreshold
            ? 0
            : settings.deliveryFee
          : 0;
      return apiOk({
        subtotal,
        discount,
        tax,
        deliveryFee,
        total: taxable + tax + deliveryFee,
        settings,
      });
    }

    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? 'Invalid', 400);
    const order = await createOrder(parsed.data, user?.id);
    return apiOk({ order }, { status: 201 });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Checkout failed', 500);
  }
}
