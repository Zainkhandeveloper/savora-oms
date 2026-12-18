import { roleHome, roleLabels as rbacLabels } from '@/lib/rbac/permissions';

export const siteConfig = {
  name: process.env.NEXT_PUBLIC_APP_NAME ?? 'Savora',
  tagline: 'Authentic Pakistani Restaurant Order Management',
  description:
    'Order delicious Pakistani cuisine for dine-in, takeaway, or delivery. Real-time tracking, seamless payments, and a warm dining experience.',
  logo: '/images/logo.svg',
  email: process.env.NEXT_PUBLIC_COMPANY_EMAIL ?? 'hello@savora.pk',
  supportEmail: process.env.ORDER_NOTIFICATION_EMAIL ?? 'orders@savora.pk',
  phone: process.env.NEXT_PUBLIC_PHONE_DISPLAY ?? '+92 300 1234567',
  address: '12 Jinnah Avenue, Blue Area, Islamabad',
  currency: 'pkr',
  currencySymbol: 'Rs.',
  taxRate: 0.05,
  /** Stored in paisa (1 Rs = 100) */
  deliveryFee: 15000,
  freeDeliveryThreshold: 250000,
  openingHours: 'Mon–Sun: 11:00 AM – 11:00 PM',
};

/** Format minor units (paisa) as Pakistani Rupees */
export function formatPrice(paisa: number): string {
  const rupees = Math.round(Number(paisa) / 100);
  return `Rs. ${rupees.toLocaleString('en-PK')}`;
}

export function formatPriceWhole(paisa: number): string {
  return formatPrice(paisa);
}

/** Convert rupees (UI input) to paisa for storage */
export function rupeesToPaisa(rupees: number): number {
  return Math.round(Number(rupees) * 100);
}

/** Convert paisa to rupees for form inputs */
export function paisaToRupees(paisa: number): number {
  return Math.round(Number(paisa) / 100);
}

export const roleRoutes = roleHome;
export const roleLabels = rbacLabels;
