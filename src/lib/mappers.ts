import type { Database } from '@/types/database';
import { readAdjustmentMarker } from '@/lib/order-adjustment';
import type {
  Address,
  Coupon,
  Ingredient,
  MenuAddon,
  MenuCategory,
  MenuItem,
  MenuVariant,
  Order,
  OrderItem,
  OrderStatus,
  OrderTimelineEvent,
  RestaurantTable,
  RestaurantSettings,
  SessionUser,
  UserRole,
} from '@/types';

type AddressRow = Database['public']['Tables']['addresses']['Row'];
type CategoryRow = Database['public']['Tables']['categories']['Row'];
type MenuRow = Database['public']['Tables']['menu_items']['Row'];
type OrderRow = Database['public']['Tables']['orders']['Row'];
type OrderItemRow = Database['public']['Tables']['order_items']['Row'];
type EventRow = Database['public']['Tables']['order_status_events']['Row'];
type IngredientRow = Database['public']['Tables']['ingredients']['Row'];
type CouponRow = Database['public']['Tables']['coupons']['Row'];
type TableRow = Database['public']['Tables']['restaurant_tables']['Row'];
type SettingsRow = Database['public']['Tables']['restaurant_settings']['Row'];

export function mapProfile(
  row: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    phone: string | null;
    role: string;
    restaurant_id?: string | null;
    restaurant_name?: string | null;
  },
  emailVerified = true,
): SessionUser {
  return {
    id: row.id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    role: row.role as UserRole,
    emailVerified,
    phone: row.phone ?? undefined,
    restaurantId: row.restaurant_id ?? undefined,
    restaurantName: row.restaurant_name ?? undefined,
  };
}

export function mapAddress(row: AddressRow): Address {
  return {
    id: row.id,
    userId: row.user_id,
    label: row.label,
    line1: row.line1,
    line2: row.line2 ?? undefined,
    city: row.city,
    postcode: row.postcode,
    isDefault: row.is_default,
  };
}

export function mapCategory(row: CategoryRow): MenuCategory {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    image: row.image,
    sortOrder: row.sort_order,
    subcategories: (row.subcategories as MenuCategory['subcategories']) ?? [],
  };
}

export function mapMenuItem(row: MenuRow): MenuItem {
  const restaurantId = (row as MenuRow & { restaurant_id?: string | null }).restaurant_id ?? undefined;
  return {
    id: row.id,
    restaurantId,
    categoryId: row.category_id,
    subcategoryId: row.subcategory_id ?? undefined,
    name: row.name,
    description: row.description,
    image: row.image,
    basePrice: row.base_price,
    sizes: (row.sizes as unknown as MenuVariant[]) ?? [],
    addons: (row.addons as unknown as MenuAddon[]) ?? [],
    isAvailable: row.is_available,
    isPopular: row.is_popular,
    isFeatured: row.is_featured,
    prepTimeMinutes: row.prep_time_minutes,
    tags: row.tags ?? [],
    discountPercent: row.discount_percent ?? undefined,
  };
}

export function mapIngredient(row: IngredientRow): Ingredient {
  const unitKind =
    'unit_kind' in row && typeof (row as { unit_kind?: string }).unit_kind === 'string'
      ? ((row as { unit_kind: string }).unit_kind as Ingredient['unitKind'])
      : undefined;
  return {
    id: row.id,
    name: row.name,
    unit: row.unit,
    unitKind,
    quantity: Number(row.quantity),
    minStock: Number(row.min_stock),
    expiryDate: row.expiry_date ?? undefined,
    supplier: row.supplier ?? undefined,
  };
}

export function mapCoupon(row: CouponRow): Coupon {
  return {
    id: row.id,
    code: row.code,
    description: row.description,
    discountType: row.discount_type,
    discountValue: row.discount_value,
    minOrderAmount: row.min_order_amount,
    maxUses: row.max_uses,
    usedCount: row.used_count,
    isActive: row.is_active,
    expiresAt: row.expires_at ?? undefined,
  };
}

export function mapTable(row: TableRow): RestaurantTable {
  return {
    id: row.id,
    number: row.number,
    seats: row.seats,
    status: row.status,
    currentOrderId: row.current_order_id ?? undefined,
    updatedAt: row.updated_at,
  };
}

export function mapSettings(row: SettingsRow): RestaurantSettings {
  return {
    name: row.name,
    tagline: row.tagline,
    email: row.email,
    supportEmail: row.support_email,
    phone: row.phone,
    address: row.address,
    currency: row.currency,
    currencySymbol: row.currency_symbol,
    taxRate: Number(row.tax_rate),
    deliveryFee: row.delivery_fee,
    freeDeliveryThreshold: row.free_delivery_threshold,
    maxPreparingOrders: Math.max(1, Number(row.max_preparing_orders ?? 5) || 5),
    openingHours: row.opening_hours,
    heroEyebrow: row.hero_eyebrow ?? 'Premium Dining Experience',
    heroTitle: row.hero_title ?? 'Taste the Extraordinary',
    heroSubtitle:
      row.hero_subtitle ??
      'Order dine-in, takeaway, or delivery with real-time tracking and seamless payments.',
    featuredTitle: row.featured_title ?? 'Featured Dishes',
    featuredSubtitle: row.featured_subtitle ?? "Chef's special selections",
  };
}

export function mapOrderItem(row: OrderItemRow): OrderItem {
  const marked = readAdjustmentMarker(row.notes);
  const columnAdjustment = (row.adjustment as OrderItem['adjustment']) || 'none';
  const useMarker = columnAdjustment === 'none' && marked.adjustment && marked.adjustment !== 'none';
  return {
    id: row.id,
    menuItemId: row.menu_item_id ?? '',
    name: row.name,
    quantity: row.quantity,
    unitPrice: row.unit_price,
    sizeName: row.size_name ?? undefined,
    addons: (row.addons as OrderItem['addons']) ?? [],
    notes: marked.notes,
    subtotal: row.subtotal,
    originalSubtotal: useMarker
      ? marked.originalSubtotal
      : (row.original_subtotal ?? marked.originalSubtotal ?? row.subtotal),
    adjustment: useMarker ? marked.adjustment : columnAdjustment,
    adjustmentNote: useMarker ? marked.adjustmentNote : (row.adjustment_note ?? marked.adjustmentNote ?? undefined),
  };
}

export function mapOrder(
  row: OrderRow,
  items: OrderItemRow[] = [],
  events: EventRow[] = [],
): Order {
  const timeline: OrderTimelineEvent[] = events
    .slice()
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((e) => ({
      status: e.status as OrderStatus,
      timestamp: e.created_at,
      note: e.note ?? undefined,
    }));

  return {
    id: row.id,
    orderNumber: row.order_number,
    userId: row.user_id ?? undefined,
    restaurantId: (row as OrderRow & { restaurant_id?: string | null }).restaurant_id ?? undefined,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    type: row.type,
    status: row.status,
    items: items.map(mapOrderItem),
    subtotal: row.subtotal,
    tax: row.tax,
    deliveryFee: row.delivery_fee,
    discount: row.discount,
    total: row.total,
    couponCode: row.coupon_code ?? undefined,
    tableNumber: row.table_number ?? undefined,
    deliveryAddress: (row.delivery_address as unknown as Order['deliveryAddress']) ?? undefined,
    notes: row.notes ?? undefined,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    stripePaymentIntentId: row.stripe_payment_intent_id ?? undefined,
    assignedWaiterId: row.assigned_waiter_id ?? undefined,
    priority: (row.priority as 'normal' | 'high') ?? 'normal',
    timeline,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
