-- Bring existing databases in line with PKR settings.
-- After this, re-run supabase/seed.sql to refresh Pakistani menu items + coupons.
-- Then: npm run seed:users  (updates demo profile names)

UPDATE public.restaurant_settings SET
  name = 'Savora',
  tagline = 'Authentic Pakistani Cuisine',
  email = 'hello@savora.pk',
  support_email = 'orders@savora.pk',
  phone = '+92 300 1234567',
  address = '12 Jinnah Avenue, Blue Area, Islamabad',
  currency = 'pkr',
  currency_symbol = 'Rs.',
  tax_rate = 0.05,
  delivery_fee = 15000,
  free_delivery_threshold = 250000,
  opening_hours = 'Mon–Sun: 11:00 AM – 11:00 PM',
  updated_at = NOW()
WHERE id = 1;
