'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Tag } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Label } from '@/components/ui/label';
import { ErrorState } from '@/components/shared/ErrorState';
import { LoadingState } from '@/components/shared/LoadingState';
import { FieldError } from '@/components/shared/FormMessage';
import { fetchJson, friendlyError } from '@/lib/errors';
import { toast } from 'sonner';
import MarketingNavbar from '@/components/layout/MarketingNavbar';
import MarketingFooter from '@/components/layout/MarketingFooter';
import { useCartStore } from '@/stores/cart-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { EmptyState } from '@/components/shared/EmptyState';
import { RemoteImage } from '@/components/shared/RemoteImage';
import { formatPrice, siteConfig } from '@/lib/config';
import type { MenuItem } from '@/types';

export default function CartPage() {
  const { items, updateQuantity, removeItem, updateNotes, couponCode, setCoupon, itemCount, addItem } = useCartStore();
  const router = useRouter();
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const [menuItems, setMenuItems] = useState<Record<string, MenuItem>>({});
  const [couponInput, setCouponInput] = useState(couponCode ?? '');
  const [discount, setDiscount] = useState(0);

  useEffect(() => {
    fetchJson<{ items?: MenuItem[] }>('/api/menu')
      .then((data) => {
        const map: Record<string, MenuItem> = {};
        (data.items ?? []).forEach((item: MenuItem) => { map[item.id] = item; });
        setMenuItems(map);
      })
      .catch((err: Error) => setMenuError(err.message))
      .finally(() => setLoadingMenu(false));
  }, [reloadKey]);

  // HCI (easy reversal of actions): removing a dish can be undone from the toast
  const removeWithUndo = (cartItem: (typeof items)[0], name: string) => {
    removeItem(cartItem.menuItemId, cartItem.sizeId);
    toast(`${name} removed from your cart`, {
      action: { label: 'Undo', onClick: () => addItem(cartItem) },
      duration: 8000,
    });
  };

  const getItemPrice = (cartItem: typeof items[0]) => {
    const menuItem = menuItems[cartItem.menuItemId];
    if (!menuItem) return 0;
    let price = menuItem.basePrice;
    if (menuItem.discountPercent) price = Math.round(price * (1 - menuItem.discountPercent / 100));
    const size = cartItem.sizeId ? menuItem.sizes.find((s) => s.id === cartItem.sizeId) : undefined;
    if (size) price += size.priceModifier;
    cartItem.addonIds.forEach((id) => {
      const addon = menuItem.addons.find((a) => a.id === id);
      if (addon) price += addon.price;
    });
    return price * cartItem.quantity;
  };

  const subtotal = items.reduce((sum, item) => sum + getItemPrice(item), 0);
  const tax = Math.round((subtotal - discount) * siteConfig.taxRate);
  const total = subtotal - discount + tax;

  const applyCoupon = async () => {
    setCouponError(null);
    if (!couponInput.trim()) {
      setCouponError('Type a coupon code first.');
      return;
    }
    setApplying(true);
    let res: Response;
    let data: { valid?: boolean; coupon?: { discountType: string; discountValue: number }; error?: string };
    try {
      res = await fetch('/api/customer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'validate-coupon', code: couponInput, subtotal }),
      });
      data = await res.json().catch(() => ({}));
    } catch (err) {
      setCouponError(friendlyError(err));
      setApplying(false);
      return;
    }
    setApplying(false);
    if (res.ok && data.valid && data.coupon) {
      const disc =
        data.coupon.discountType === 'percentage'
          ? Math.round(subtotal * (data.coupon.discountValue / 100))
          : data.coupon.discountValue;
      setDiscount(disc);
      setCoupon(couponInput);
      toast.success(`Coupon ${couponInput} applied`);
    } else {
      // HCI: specific, inline, recoverable error message
      setCouponError(data.error ?? `"${couponInput}" isn’t a valid coupon, or it has expired. Check the spelling and try again.`);
    }
  };

  if (itemCount() === 0) {
    return (
      <>
        <MarketingNavbar />
        <main id="main-content" tabIndex={-1} className="mx-auto max-w-3xl px-4 py-20">
          <h1 className="mb-6 text-3xl font-bold">Your Cart</h1>
          <EmptyState
            icon={ShoppingBag}
            title="Your cart is empty"
            description="Browse our menu and add some delicious dishes to get started."
            actionLabel="Browse the menu"
            onAction={() => router.push('/menu')}
          />
        </main>
        <MarketingFooter />
      </>
    );
  }

  return (
    <>
      <MarketingNavbar />
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold">Your Cart</h1>
        <p className="mt-1 text-muted-foreground" aria-live="polite">
          {itemCount()} item{itemCount() === 1 ? '' : 's'}
        </p>

        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {loadingMenu && <LoadingState label="Loading your cart" count={items.length || 2} />}
            {menuError && (
              <ErrorState
                title="We couldn’t load your cart details"
                message={`${menuError} Your items are saved.`}
                onRetry={() => {
                  setMenuError(null);
                  setLoadingMenu(true);
                  setReloadKey((k) => k + 1);
                }}
              />
            )}
            {!loadingMenu && !menuError && items.map((cartItem) => {
              const menuItem = menuItems[cartItem.menuItemId];
              if (!menuItem) return null;
              const key = `${cartItem.menuItemId}-${cartItem.sizeId ?? 'default'}`;
              return (
                <Card key={key} className="border-border/60 bg-card">
                  <CardContent className="flex gap-4 p-4">
                    <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl">
                      <RemoteImage
                        src={menuItem.image}
                        alt={menuItem.name}
                        fill
                        sizes="96px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between">
                        <div>
                          <h2 className="text-base font-semibold">{menuItem.name}</h2>
                          {cartItem.sizeId && (
                            <p className="text-sm text-muted-foreground">
                              {menuItem.sizes.find((s) => s.id === cartItem.sizeId)?.name}
                            </p>
                          )}
                        </div>
                        <p className="font-bold">{formatPrice(getItemPrice(cartItem))}</p>
                      </div>
                      <Label htmlFor={`notes-${key}`} className="mt-2 text-sm text-muted-foreground">
                        Special instructions (optional)
                      </Label>
                      <Textarea
                        id={`notes-${key}`}
                        placeholder="e.g. less spicy, no onions"
                        maxLength={200}
                        className="mt-1 min-h-[60px] text-sm"
                        value={cartItem.notes ?? ''}
                        onChange={(e) => updateNotes(cartItem.menuItemId, e.target.value, cartItem.sizeId)}
                      />
                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center gap-2" role="group" aria-label={`Quantity of ${menuItem.name}`}>
                          <Button
                            variant="outline"
                            size="icon"
                            aria-label={`Decrease quantity of ${menuItem.name}`}
                            disabled={cartItem.quantity <= 1}
                            onClick={() => updateQuantity(cartItem.menuItemId, cartItem.quantity - 1, cartItem.sizeId)}
                          >
                            <Minus className="h-4 w-4" aria-hidden="true" />
                          </Button>
                          <span className="w-8 text-center text-lg font-semibold" aria-live="polite">
                            {cartItem.quantity}
                          </span>
                          <Button
                            variant="outline"
                            size="icon"
                            aria-label={`Increase quantity of ${menuItem.name}`}
                            disabled={cartItem.quantity >= 99}
                            onClick={() => updateQuantity(cartItem.menuItemId, cartItem.quantity + 1, cartItem.sizeId)}
                          >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </div>
                        <Button
                          variant="ghost"
                          className="text-destructive"
                          onClick={() => removeWithUndo(cartItem, menuItem.name)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          Remove
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div>
            <Card className="sticky top-24 border-border/60 bg-card">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <form
                  className="space-y-1.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    applyCoupon();
                  }}
                >
                  <Label htmlFor="coupon">Coupon code (optional)</Label>
                  <div className="flex gap-2">
                    <Input
                      id="coupon"
                      placeholder="e.g. WELCOME10"
                      value={couponInput}
                      aria-invalid={!!couponError}
                      aria-describedby={couponError ? 'coupon-error' : undefined}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        setCouponError(null);
                      }}
                    />
                    <Button type="submit" variant="outline" disabled={applying}>
                      {applying ? 'Checking…' : 'Apply'}
                    </Button>
                  </div>
                  <FieldError id="coupon-error" message={couponError ?? undefined} />
                </form>
                <Separator />
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between font-medium text-emerald-700 dark:text-emerald-300">
                      <span className="flex items-center gap-1"><Tag className="h-4 w-4" aria-hidden="true" />Discount ({couponCode})</span>
                      <span>-{formatPrice(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tax ({(siteConfig.taxRate * 100).toFixed(0)}%)</span>
                    <span>{formatPrice(tax)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span>{formatPrice(total)}</span>
                  </div>
                </div>
                <Button className="w-full bg-gradient-to-r from-violet-600 to-indigo-600" size="lg" asChild>
                  <Link href="/checkout">
                    Proceed to Checkout
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <MarketingFooter />
    </>
  );
}
