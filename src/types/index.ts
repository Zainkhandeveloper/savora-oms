export type UserRole =
  | 'superadmin'
  | 'admin'
  | 'manager'
  | 'waiter'
  | 'kitchen'
  | 'cashier'
  | 'customer';

export type OrderType = 'dine-in' | 'takeaway' | 'delivery';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'out-for-delivery'
  | 'delivered'
  | 'completed'
  | 'cancelled';

export type PaymentMethod = 'card' | 'cash' | 'cod';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type TableStatus = 'available' | 'occupied' | 'reserved' | 'cleaning';

export interface SessionUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  emailVerified: boolean;
  phone?: string;
  restaurantId?: string;
  restaurantName?: string;
}

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  description: string;
  cuisine: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  image: string;
  isActive: boolean;
  maxPreparingOrders: number;
  createdAt: string;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  line1: string;
  line2?: string;
  city: string;
  postcode: string;
  isDefault: boolean;
  latitude?: number;
  longitude?: number;
}

export interface MenuVariant {
  id: string;
  name: string;
  priceModifier: number;
}

export interface MenuAddon {
  id: string;
  name: string;
  price: number;
}

export interface MenuItemRecipeLine {
  ingredientId: string;
  quantityPerServing: number;
  ingredientName?: string;
  unit?: string;
  stockOnHand?: number;
  minStock?: number;
}

export interface MenuItem {
  id: string;
  restaurantId?: string;
  restaurantName?: string;
  categoryId: string;
  subcategoryId?: string;
  name: string;
  description: string;
  image: string;
  basePrice: number;
  sizes: MenuVariant[];
  addons: MenuAddon[];
  isAvailable: boolean;
  isPopular: boolean;
  isFeatured: boolean;
  prepTimeMinutes: number;
  tags: string[];
  discountPercent?: number;
  /** Linked inventory usage per 1 order of this dish */
  recipe?: MenuItemRecipeLine[];
  /** Computed from recipe + stock (ok | low | out) */
  stockStatus?: 'ok' | 'low' | 'out';
  /** False when recipe cannot fulfill at least 1 serving */
  inStock?: boolean;
}

export interface MenuCategory {
  id: string;
  name: string;
  description: string;
  image: string;
  sortOrder: number;
  subcategories: { id: string; name: string }[];
}

export interface CartItemSelection {
  menuItemId: string;
  quantity: number;
  sizeId?: string;
  addonIds: string[];
  notes?: string;
}

export type OrderItemAdjustment = 'none' | 'returned' | 'comped';

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  sizeName?: string;
  addons: { name: string; price: number }[];
  notes?: string;
  subtotal: number;
  /** Price before a return or complimentary adjustment */
  originalSubtotal?: number;
  adjustment?: OrderItemAdjustment;
  adjustmentNote?: string;
}

export interface OrderTimelineEvent {
  status: OrderStatus;
  timestamp: string;
  note?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  restaurantId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  type: OrderType;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  deliveryFee: number;
  discount: number;
  total: number;
  couponCode?: string;
  tableNumber?: string;
  deliveryAddress?: Address;
  notes?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  stripePaymentIntentId?: string;
  assignedWaiterId?: string;
  priority: 'normal' | 'high';
  timeline: OrderTimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface Ingredient {
  id: string;
  name: string;
  /** Display unit: kg | g | piece | liter | ml */
  unit: string;
  /** weight | piece | volume */
  unitKind?: 'weight' | 'piece' | 'volume';
  quantity: number;
  minStock: number;
  expiryDate?: string;
  supplier?: string;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxUses: number;
  usedCount: number;
  isActive: boolean;
  expiresAt?: string;
}

export interface RestaurantTable {
  id: string;
  number: number;
  seats: number;
  status: TableStatus;
  currentOrderId?: string;
  updatedAt: string;
}

export interface RestaurantSettings {
  name: string;
  tagline: string;
  email: string;
  supportEmail: string;
  phone: string;
  address: string;
  currency: string;
  currencySymbol: string;
  taxRate: number;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  /** How many orders the kitchen may have in Preparing at once */
  maxPreparingOrders: number;
  openingHours: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  featuredTitle: string;
  featuredSubtitle: string;
}

export interface AnalyticsSummary {
  revenue: number;
  orders: number;
  customers: number;
  inventoryAlerts: number;
  averageOrderValue: number;
  revenueTrend: { date: string; revenue: number }[];
  ordersPerDay: { date: string; count: number }[];
  popularDishes: { name: string; count: number; revenue: number }[];
  customerRetention: { month: string; returning: number; new: number }[];
}

export interface ProfileUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  restaurantId?: string;
  restaurantName?: string;
  createdAt: string;
  updatedAt: string;
}
