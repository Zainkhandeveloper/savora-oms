'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import MarketingNavbar from '@/components/layout/MarketingNavbar';
import MarketingFooter from '@/components/layout/MarketingFooter';
import { useCartStore } from '@/stores/cart-store';
import { useAuth } from '@/contexts/auth-context';
import { StripePayment } from '@/features/checkout/StripePayment';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatPrice } from '@/lib/config';
import type { Address, OrderType, PaymentMethod } from '@/types';
import { cn } from '@/lib/utils';
import { confetti } from '@/lib/fx';
import { Utensils, ShoppingBag, Truck, CreditCard, Banknote, Plus, Pencil, Trash2, CheckCircle2 } from 'lucide-react';
import { FieldError, FieldHint, FormAlert } from '@/components/shared/FormMessage';
import { friendlyError } from '@/lib/errors';
import { PhoneField } from '@/components/shared/PhoneField';
import { AddressFormModal } from '@/components/addresses/AddressFormModal';
import { parsePkPhone } from '@/lib/phone';
import { useConfirm } from '@/components/shared/ConfirmDialog';

// HCI (learnability): each option says in plain words what it means
const orderTypes: { type: OrderType; label: string; hint: string; icon: typeof Utensils }[] = [
  { type: 'dine-in', label: 'Dine in', hint: 'Eat at the restaurant', icon: Utensils },
  { type: 'takeaway', label: 'Takeaway', hint: 'Collect it yourself', icon: ShoppingBag },
  { type: 'delivery', label: 'Delivery', hint: 'We bring it to you', icon: Truck },
];

const paymentMethods: { method: PaymentMethod; label: string; icon: typeof CreditCard }[] = [
  { method: 'card', label: 'Card (online)', icon: CreditCard },
  { method: 'cash', label: 'Cash at the counter', icon: Banknote },
  { method: 'cod', label: 'Cash on Delivery', icon: Banknote },
];

export default function CheckoutPage() {
  const confirm = useConfirm();
  const router = useRouter();
  const { user } = useAuth();
  const { items, couponCode, clearCart, restaurantId } = useCartStore();
  const [orderType, setOrderType] = useState<OrderType>('takeaway');
  // Delivery is cash on delivery only; other order types offer card or cash.
  // Derived from the order type instead of being re-set by an effect.
  const [paymentChoice, setPaymentMethod] = useState<PaymentMethod>('card');
  const paymentMethod: PaymentMethod =
    orderType === 'delivery' ? 'cod' : paymentChoice === 'cod' ? 'cash' : paymentChoice;
  const [tableNumber, setTableNumber] = useState('');
  const [notes, setNotes] = useState('');
  // Name and email are read-only and always come from the signed-in account.
  const name = user?.firstName ? `${user.firstName} ${user.lastName}` : '';
  const email = user?.email ?? '';
  // Pre-filled from the account until the customer types their own number.
  const [phoneInput, setPhone] = useState<string | null>(null);
  const phone = phoneInput ?? user?.phone ?? '';
  const [submitting, setSubmitting] = useState(false);
  const [estimatedTotal, setEstimatedTotal] = useState(0);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState('');
  const [addressOpen, setAddressOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const orderPlaced = useRef(false);

  useEffect(() => {
    // Skip once an order was placed: clearing the cart must not send the customer to
    // the empty cart page instead of their new order.
    if (items.length === 0 && !orderPlaced.current) router.push('/cart');
  }, [items, router]);

  useEffect(() => {
    if (user) {
      fetch('/api/customer?action=addresses')
        .then((r) => r.json())
        .then((d) => {
          const list = d.addresses ?? [];
          setAddresses(list);
          const def = list.find((a: Address) => a.isDefault) ?? list[0];
          if (def) setAddressId(def.id);
        });
    }
  }, [user]);

  useEffect(() => {
    if (!items.length) return;
    let cancelled = false;
    fetch('/api/v1/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'quote',
        items,
        type: orderType,
        couponCode,
      }),
    })
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled) setEstimatedTotal(json.data?.total ?? 0);
      })
      .catch(() => {
        if (!cancelled) setEstimatedTotal(0);
      });
    return () => {
      cancelled = true;
    };
  }, [items, orderType, couponCode]);


  const reloadAddresses = async (selectId?: string) => {
    const res = await fetch('/api/customer?action=addresses');
    const data = await res.json();
    const list: Address[] = data.addresses ?? [];
    setAddresses(list);
    if (selectId && list.some((a) => a.id === selectId)) setAddressId(selectId);
    else if (!list.some((a) => a.id === addressId)) {
      const def = list.find((a) => a.isDefault) ?? list[0];
      setAddressId(def?.id ?? '');
    }
  };

  const removeAddress = async (id: string, label: string) => {
    if (
      !(await confirm({
        title: `Remove the "${label}" address?`,
        description: 'You can add it again later.',
        confirmLabel: 'Remove',
      }))
    )
      return;
    const res = await fetch(`/api/customer?addressId=${id}`, { method: 'DELETE' }).catch(() => null);
    if (!res?.ok) {
      toast.error('We couldn’t remove that address. Please try again.');
      return;
    }
    toast.success('Address removed');
    if (addressId === id) setAddressId('');
    reloadAddresses();
  };

  const visiblePayments =
    orderType === 'delivery'
      ? paymentMethods.filter((entry) => entry.method === 'cod')
      : paymentMethods.filter((entry) => entry.method === 'card' || entry.method === 'cash');

  const placeOrder = async (stripePaymentIntentId?: string) => {
    // HCI (error prevention + recovery): problems are shown next to the field
    // they belong to, and focus moves there so the user knows what to fix.
    setOrderError(null);
    const phoneCheck = parsePkPhone(phone, true);
    if (!phoneCheck.ok || !phoneCheck.value) {
      const msg = phoneCheck.ok ? 'Enter your phone number so the restaurant can contact you.' : phoneCheck.message;
      setPhoneError(msg);
      document.getElementById('checkout-phone')?.focus();
      return;
    }
    setPhoneError(null);
    if (orderType === 'delivery' && !addressId) {
      setAddressError('Choose a delivery address, or add a new one.');
      document.getElementById('delivery-address-group')?.scrollIntoView({ block: 'center' });
      return;
    }
    setAddressError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: orderType,
          customerName: name,
          customerEmail: email,
          customerPhone: phoneCheck.value,
          items,
          tableNumber: orderType === 'dine-in' ? tableNumber : undefined,
          addressId: orderType === 'delivery' ? addressId : undefined,
          notes,
          couponCode: couponCode || undefined,
          paymentMethod,
          stripePaymentIntentId,
          restaurantId: restaurantId ?? undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Your order could not be placed.');
      orderPlaced.current = true;
      clearCart();
      // Celebrate (decorative; skipped with reduced motion). It keeps playing on the next page.
      confetti();
      toast.success('Order placed! You can follow its progress on the next page.');
      router.push(`/orders/${data.order.id}`);
    } catch (err) {
      const msg = friendlyError(err, 'Your order could not be placed.');
      setOrderError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <MarketingNavbar />
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold">Checkout</h1>
        {/* HCI (visibility + reduce memory load): the 3 steps are numbered so users know where they are */}
        <p className="mt-1 text-muted-foreground">Three quick steps: how you want your food, your details, and payment.</p>

        <div className="mt-8 space-y-6">
          <Card className="border-border/60 bg-card">
            <CardHeader><CardTitle><h2 id="step-type">Step 1 of 3: How do you want your order?</h2></CardTitle></CardHeader>
            <CardContent>
              <div role="radiogroup" aria-labelledby="step-type" className="grid gap-3 sm:grid-cols-3">
                {orderTypes.map(({ type, label, hint, icon: Icon }) => {
                  const selected = orderType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setOrderType(type)}
                      className={cn(
                        'relative flex min-h-24 flex-col items-center justify-center gap-1 rounded-xl border-2 p-4 text-center transition-all',
                        selected
                          ? 'border-violet-700 bg-violet-50 dark:bg-violet-950/30'
                          : 'border-border hover:border-violet-300',
                      )}
                    >
                      {selected && (
                        <CheckCircle2 className="absolute right-2 top-2 h-5 w-5 text-violet-700 dark:text-violet-300" aria-hidden="true" />
                      )}
                      <Icon className="h-6 w-6" aria-hidden="true" />
                      <span className="font-semibold">{label}</span>
                      <span className="text-sm text-muted-foreground">{hint}</span>
                    </button>
                  );
                })}
              </div>
              {orderType === 'dine-in' && (
                <div className="mt-4 space-y-1.5">
                  <Label htmlFor="table-number">Table number</Label>
                  <Input
                    id="table-number"
                    inputMode="numeric"
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="e.g. 5"
                    aria-describedby="table-hint"
                    className="max-w-40"
                  />
                  <FieldHint id="table-hint">The number is on a card on your table. Leave blank if you don’t know it.</FieldHint>
                </div>
              )}
              {orderType === 'delivery' && (
                <div id="delivery-address-group" className="mt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <Label id="delivery-address-label">Delivery address</Label>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditingAddress(null);
                        setAddressOpen(true);
                      }}
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" /> Add address
                    </Button>
                  </div>
                  {addresses.length ? (
                    <div role="radiogroup" aria-labelledby="delivery-address-label" className="space-y-2">
                      {addresses.map((address) => (
                        <label
                          key={address.id}
                          className={cn(
                            'flex cursor-pointer items-start gap-3 rounded-xl border p-3',
                            addressId === address.id ? 'border-violet-600 bg-violet-50 dark:bg-violet-950/30' : 'border-border',
                          )}
                        >
                          <input
                            type="radio"
                            name="delivery-address"
                            className="mt-1 h-5 w-5 accent-violet-700"
                            checked={addressId === address.id}
                            onChange={() => {
                              setAddressId(address.id);
                              setAddressError(null);
                            }}
                          />
                          <span className="flex-1 text-sm">
                            <span className="font-medium">{address.label}</span>
                            {address.isDefault ? ' · Default' : ''}
                            <span className="mt-0.5 block text-muted-foreground">
                              {address.line1}
                              {address.line2 ? `, ${address.line2}` : ''}, {address.city} {address.postcode}
                            </span>
                          </span>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label={`Edit address ${address.label}`}
                            onClick={(event) => {
                              event.preventDefault();
                              setEditingAddress(address);
                              setAddressOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label={`Remove address ${address.label}`}
                            onClick={(event) => {
                              event.preventDefault();
                              removeAddress(address.id, address.label);
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                          </Button>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No saved addresses yet. Add one to continue with delivery.
                    </p>
                  )}
                  <FieldError id="address-error" message={addressError ?? undefined} />
                </div>
              )}
              {estimatedTotal > 0 && (
                <p className="mt-4 text-base font-medium" aria-live="polite">
                  Estimated total: {formatPrice(estimatedTotal)}
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/60 bg-card">
            <CardHeader><CardTitle><h2>Step 2 of 3: Your contact details</h2></CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="checkout-name">Name</Label>
                <Input id="checkout-name" value={name} readOnly aria-describedby="account-hint" autoComplete="name" className="bg-muted/50" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="checkout-email">Email</Label>
                <Input id="checkout-email" type="email" value={email} readOnly aria-describedby="account-hint" autoComplete="email" className="bg-muted/50" />
                <FieldHint id="account-hint">Name and email come from your account. You can change them in your Profile.</FieldHint>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="checkout-phone">Phone number (required)</Label>
                <PhoneField
                  id="checkout-phone"
                  error={!!phoneError}
                  value={phone}
                  onChange={(v) => {
                    setPhone(v);
                    setPhoneError(null);
                  }}
                />
                <FieldError id="checkout-phone-error" message={phoneError ?? undefined} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="checkout-notes">Notes for the restaurant (optional)</Label>
                <Textarea
                  id="checkout-notes"
                  value={notes}
                  maxLength={300}
                  placeholder="e.g. Please ring the bell, gate is on the left"
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/60 bg-card">
            <CardHeader><CardTitle><h2 id="step-pay">Step 3 of 3: Payment</h2></CardTitle></CardHeader>
            <CardContent>
              <p className="mb-3 text-sm text-muted-foreground">
                {orderType === 'delivery'
                  ? 'Delivery orders are paid in cash when the food arrives.'
                  : 'Choose how you would like to pay.'}
              </p>
              <div role="radiogroup" aria-labelledby="step-pay" className={cn('grid gap-3', visiblePayments.length > 1 ? 'sm:grid-cols-2' : 'grid-cols-1')}>
                {visiblePayments.map(({ method, label, icon: Icon }) => {
                  const selected = paymentMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setPaymentMethod(method)}
                      className={cn(
                        'relative flex min-h-16 items-center justify-center gap-2 rounded-xl border-2 p-3 transition-all',
                        selected
                          ? 'border-violet-700 bg-violet-50 dark:bg-violet-950/30'
                          : 'border-border hover:border-violet-300',
                      )}
                    >
                      {selected && (
                        <CheckCircle2 className="absolute right-2 top-2 h-5 w-5 text-violet-700 dark:text-violet-300" aria-hidden="true" />
                      )}
                      <Icon className="h-5 w-5" aria-hidden="true" />
                      <span className="font-medium">{label}</span>
                    </button>
                  );
                })}
              </div>
              <Separator className="my-6" />
              {orderError && (
                <FormAlert title="Your order was not placed" className="mb-4">
                  {orderError} Nothing has been charged. Please try again.
                </FormAlert>
              )}
              {paymentMethod === 'card' ? (
                <StripePayment
                  amount={Math.max(estimatedTotal, 500)}
                  metadata={{ customerEmail: email }}
                  onSuccess={(piId) => placeOrder(piId)}
                  onFallback={() => placeOrder()}
                />
              ) : (
                <Button
                  onClick={() => placeOrder()}
                  disabled={submitting || !name || !email || !phone}
                  className="w-full bg-gradient-to-r from-violet-600 to-indigo-600"
                  size="lg"
                >
                  {submitting
                    ? 'Placing your order…'
                    : `Place order${estimatedTotal > 0 ? ` · ${formatPrice(estimatedTotal)}` : ''}`}
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      <AddressFormModal
        open={addressOpen}
        onOpenChange={setAddressOpen}
        initial={editingAddress}
        onSaved={(address) => reloadAddresses(address.id)}
      />
      <MarketingFooter />
    </>
  );
}
