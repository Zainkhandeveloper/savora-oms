'use client';

import Link from 'next/link';
import { Clock, Plus, Ban, Sparkles, Tag, Heart } from 'lucide-react';
import { useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useFavoritesStore } from '@/stores/favorites-store';
import { useRouter } from 'next/navigation';
import { useConfirm } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { RemoteImage } from '@/components/shared/RemoteImage';
import { formatPrice } from '@/lib/config';
import { useCartStore } from '@/stores/cart-store';
import type { MenuItem } from '@/types';
import { toast } from 'sonner';
import { burst, floatText, flyToCart } from '@/lib/fx';

interface MenuItemCardProps {
  item: MenuItem;
  /** Kept for callers; no longer used (cards no longer stagger in). */
  index?: number;
}

export function MenuItemCard({ item }: MenuItemCardProps) {
  const addItem = useCartStore((s) => s.addItem);
  const setRestaurant = useCartStore((s) => s.setRestaurant);
  const router = useRouter();
  const confirm = useConfirm();
  const { user } = useAuth();
  const isCustomer = user?.role === 'customer';
  const favIds = useFavoritesStore((s) => s.ids);
  const loadFavs = useFavoritesStore((s) => s.load);
  const toggleFav = useFavoritesStore((s) => s.toggle);
  const isFav = favIds.includes(item.id);

  useEffect(() => {
    if (isCustomer) loadFavs();
  }, [isCustomer, loadFavs]);

  const handleFavorite = async (e: React.MouseEvent<HTMLButtonElement>) => {
    const btn = e.currentTarget;
    // Instant, optimistic celebration when saving (not when removing).
    if (!isFav) burst(btn, '❤️', 14);
    const ok = await toggleFav(item.id);
    if (!ok) toast.error('We couldn\u2019t update your favourites. Please try again.');
    else toast.success(isFav ? `${item.name} removed from favourites` : `${item.name} saved to favourites`);
  };
  const price = item.discountPercent
    ? Math.round(item.basePrice * (1 - item.discountPercent / 100))
    : item.basePrice;

  const outOfStock = item.inStock === false || item.stockStatus === 'out' || !item.isAvailable;

  const handleAdd = async (e: React.MouseEvent<HTMLButtonElement>) => {
    const btn = e.currentTarget;
    if (outOfStock) {
      toast.error(`${item.name} is out of stock`);
      return;
    }
    // HCI (error prevention): adding a dish from another restaurant used to
    // empty the cart silently. Now the user is warned and can cancel.
    const cart = useCartStore.getState();
    if (
      item.restaurantId &&
      cart.restaurantId &&
      cart.restaurantId !== item.restaurantId &&
      cart.items.length > 0
    ) {
      const ok = await confirm({
        title: 'Start a new cart?',
        description: `Your cart has dishes from ${cart.restaurantName ?? 'another restaurant'}. You can only order from one restaurant at a time, so adding ${item.name} will remove them.`,
        confirmLabel: 'Start new cart',
        cancelLabel: 'Keep my cart',
      });
      if (!ok) return;
    }
    if (item.restaurantId) {
      setRestaurant(item.restaurantId, item.restaurantName ?? 'Restaurant');
    }
    addItem({
      menuItemId: item.id,
      quantity: 1,
      sizeId: item.sizes[0]?.id,
      addonIds: [],
    });
    // HCI (feedback + visibility): the dish visibly flies into the cart icon, "+1" floats up.
    const card = btn.closest('[data-dish-card]');
    flyToCart(card?.querySelector('img') ?? card ?? btn, item.image);
    floatText(btn, '+1');
    // HCI (feedback): confirm the action and offer the next step
    toast.success(`${item.name} added to your cart`, {
      action: { label: 'View cart', onClick: () => router.push('/cart') },
    });
  };

  return (
    // Plain CSS fade-in (all cards at once). The old per-card JS animation delayed the
    // last dish of a long menu by several seconds.
    <div data-dish-card className="h-full animate-in fade-in slide-in-from-bottom-2 duration-300">
      <Card className="group relative flex h-full flex-col overflow-hidden border-border/60 bg-card transition-[translate,box-shadow,border-color] duration-300 hover:-translate-y-1.5 hover:border-violet-400/60 hover:shadow-2xl hover:shadow-violet-600/15">
        {/* Light sweep across the card on hover */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full motion-reduce:hidden"
        />
        <div className="relative aspect-[4/3] overflow-hidden">
          <RemoteImage
            src={item.image}
            alt={item.name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {item.isPopular && !outOfStock && (
            <Badge className="absolute left-3 top-3 bg-violet-700">
              <Sparkles aria-hidden="true" />
              Popular
            </Badge>
          )}
          {outOfStock && (
            <Badge className="absolute left-3 top-3 bg-red-700 text-white">
              <Ban aria-hidden="true" />
              Out of stock
            </Badge>
          )}
          {isCustomer && (
            <button
              type="button"
              onClick={handleFavorite}
              aria-pressed={isFav}
              aria-label={isFav ? `Remove ${item.name} from favourites` : `Save ${item.name} to favourites`}
              className="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-background/95 shadow-md hover:bg-background"
            >
              <Heart className={isFav ? 'h-5 w-5 fill-red-600 text-red-600' : 'h-5 w-5 text-foreground'} aria-hidden="true" />
            </button>
          )}
          {item.discountPercent && (
            <Badge className="absolute right-3 top-3 bg-emerald-700 text-white">
              <Tag aria-hidden="true" />
              {item.discountPercent}% off
            </Badge>
          )}
        </div>
        <CardContent className="flex flex-1 flex-col p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-semibold leading-tight">{item.name}</h3>
              {item.restaurantName && (
                <p className="mt-0.5 text-sm font-medium text-violet-700 dark:text-violet-300">{item.restaurantName}</p>
              )}
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" aria-hidden="true" />
              Ready in about {item.prepTimeMinutes} min
            </span>
          </div>
          <div className="mt-auto flex items-center justify-between pt-4">
            <div>
              {item.discountPercent ? (
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-violet-700 dark:text-violet-300">{formatPrice(price)}</span>
                  <span className="text-sm text-muted-foreground line-through">
                    <span className="sr-only">was </span>
                    {formatPrice(item.basePrice)}
                  </span>
                </div>
              ) : (
                <span className="text-lg font-bold">{formatPrice(item.basePrice)}</span>
              )}
            </div>
            <Button
              onClick={handleAdd}
              disabled={outOfStock}
              aria-label={outOfStock ? `${item.name} is unavailable` : `Add ${item.name} to cart`}
              className="bg-gradient-to-r from-violet-600 to-indigo-600"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {outOfStock ? 'Unavailable' : 'Add to cart'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function MenuItemCardLink({ item, index }: MenuItemCardProps) {
  return (
    <Link href={`/menu/${item.id}`}>
      <MenuItemCard item={item} index={index} />
    </Link>
  );
}
