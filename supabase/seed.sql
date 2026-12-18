-- Seed catalog for Pakistani restaurant (PKR prices in paisa: 1 Rs = 100)
-- Run AFTER migrations. Safe upserts where possible.

INSERT INTO public.restaurant_settings (
  id, name, tagline, email, support_email, phone, address,
  currency, currency_symbol, tax_rate, delivery_fee, free_delivery_threshold, opening_hours,
  hero_eyebrow, hero_title, hero_subtitle, featured_title, featured_subtitle
)
VALUES (
  1,
  'Savora',
  'Authentic Pakistani Cuisine',
  'hello@savora.pk',
  'orders@savora.pk',
  '+92 300 1234567',
  '12 Jinnah Avenue, Blue Area, Islamabad',
  'pkr',
  'Rs.',
  0.05,
  15000,
  250000,
  'Mon–Sun: 11:00 AM – 11:00 PM',
  'Premium Dining Experience',
  'Taste the Extraordinary',
  'Order dine-in, takeaway, or delivery with real-time tracking and seamless payments.',
  'Featured Dishes',
  'Chef''s special selections'
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  tagline = EXCLUDED.tagline,
  email = EXCLUDED.email,
  support_email = EXCLUDED.support_email,
  phone = EXCLUDED.phone,
  address = EXCLUDED.address,
  currency = EXCLUDED.currency,
  currency_symbol = EXCLUDED.currency_symbol,
  tax_rate = EXCLUDED.tax_rate,
  delivery_fee = EXCLUDED.delivery_fee,
  free_delivery_threshold = EXCLUDED.free_delivery_threshold,
  opening_hours = EXCLUDED.opening_hours,
  hero_eyebrow = EXCLUDED.hero_eyebrow,
  hero_title = EXCLUDED.hero_title,
  hero_subtitle = EXCLUDED.hero_subtitle,
  featured_title = EXCLUDED.featured_title,
  featured_subtitle = EXCLUDED.featured_subtitle,
  updated_at = NOW();

INSERT INTO public.categories (id, name, description, image, sort_order, subcategories) VALUES
  ('11111111-1111-1111-1111-111111111101', 'Starters', 'Traditional Pakistani appetizers and soups',
   'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&h=300&fit=crop', 1,
   '[{"id":"sub-1","name":"Soups"},{"id":"sub-2","name":"Kebabs"}]'::jsonb),
  ('11111111-1111-1111-1111-111111111102', 'Mains', 'Biryani, karahi, and grilled specialties',
   'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=400&h=300&fit=crop', 2,
   '[{"id":"sub-3","name":"BBQ"},{"id":"sub-4","name":"Biryani"},{"id":"sub-5","name":"Karahi"}]'::jsonb),
  ('11111111-1111-1111-1111-111111111103', 'Desserts', 'Classic mithai and sweet endings',
   'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=400&h=300&fit=crop', 3, '[]'::jsonb),
  ('11111111-1111-1111-1111-111111111104', 'Beverages', 'Chai, lassi, and refreshing drinks',
   'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=400&h=300&fit=crop', 4,
   '[{"id":"sub-6","name":"Hot Drinks"},{"id":"sub-7","name":"Cold Drinks"}]'::jsonb)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  image = EXCLUDED.image,
  sort_order = EXCLUDED.sort_order,
  subcategories = EXCLUDED.subcategories;

INSERT INTO public.menu_items (
  id, category_id, subcategory_id, name, description, image, base_price, sizes, addons,
  is_available, is_popular, is_featured, prep_time_minutes, tags, discount_percent
) VALUES
(
  '22222222-2222-2222-2222-222222222201',
  '11111111-1111-1111-1111-111111111101', 'sub-1',
  'Chicken Corn Soup',
  'Creamy Pakistani-style chicken corn soup served hot with green chilli sauce',
  'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&h=300&fit=crop',
  35000,
  '[{"id":"size-s","name":"Regular","priceModifier":0},{"id":"size-l","name":"Large","priceModifier":15000}]'::jsonb,
  '[{"id":"addon-1","name":"Extra Naan","price":5000}]'::jsonb,
  TRUE, TRUE, TRUE, 12, ARRAY['soup','starter'], NULL
),
(
  '22222222-2222-2222-2222-222222222202',
  '11111111-1111-1111-1111-111111111101', 'sub-2',
  'Seekh Kebab',
  'Minced beef kebabs grilled with traditional spices, served with chutney',
  'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=400&h=300&fit=crop',
  65000, '[]'::jsonb,
  '[{"id":"addon-2","name":"Mint Raita","price":8000},{"id":"addon-3","name":"Salad","price":10000}]'::jsonb,
  TRUE, TRUE, FALSE, 18, ARRAY['bbq','starter'], NULL
),
(
  '22222222-2222-2222-2222-222222222203',
  '11111111-1111-1111-1111-111111111102', 'sub-3',
  'Chicken Tikka',
  'Charcoal-grilled chicken tikka marinated in yogurt and spices',
  'https://images.unsplash.com/photo-1599487488170-440de7369553?w=800&h=600&fit=crop',
  95000,
  '[{"id":"size-half","name":"Half","priceModifier":0},{"id":"size-full","name":"Full","priceModifier":80000}]'::jsonb,
  '[{"id":"addon-4","name":"Extra Naan","price":5000},{"id":"addon-5","name":"Chilli Sauce","price":3000}]'::jsonb,
  TRUE, TRUE, TRUE, 25, ARRAY['bbq','signature'], 10
),
(
  '22222222-2222-2222-2222-222222222204',
  '11111111-1111-1111-1111-111111111102', 'sub-4',
  'Chicken Biryani',
  'Aromatic basmati rice layered with spiced chicken, served with raita',
  'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=800&h=600&fit=crop',
  45000, '[]'::jsonb,
  '[{"id":"addon-6","name":"Extra Raita","price":8000}]'::jsonb,
  TRUE, TRUE, TRUE, 30, ARRAY['biryani','rice'], NULL
),
(
  '22222222-2222-2222-2222-222222222205',
  '11111111-1111-1111-1111-111111111102', 'sub-5',
  'Mutton Karahi',
  'Traditional mutton karahi cooked in a wok with tomatoes, ginger, and green chillies',
  'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&h=300&fit=crop',
  180000, '[]'::jsonb, '[]'::jsonb,
  TRUE, TRUE, FALSE, 40, ARRAY['karahi','mutton'], NULL
),
(
  '22222222-2222-2222-2222-222222222206',
  '11111111-1111-1111-1111-111111111103', NULL,
  'Gulab Jamun',
  'Soft milk-solid dumplings soaked in fragrant sugar syrup',
  'https://images.pexels.com/photos/15014919/pexels-photo-15014919.jpeg?auto=compress&cs=tinysrgb&w=800',
  25000, '[]'::jsonb,
  '[{"id":"addon-7","name":"Extra Scoop Ice Cream","price":15000}]'::jsonb,
  TRUE, TRUE, FALSE, 10, ARRAY['dessert','mithai'], NULL
),
(
  '22222222-2222-2222-2222-222222222207',
  '11111111-1111-1111-1111-111111111104', 'sub-6',
  'Karak Chai',
  'Strong Pakistani-style milky tea boiled with cardamom',
  'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=800&h=600&fit=crop',
  12000,
  '[{"id":"size-sm","name":"Cup","priceModifier":0},{"id":"size-md","name":"Cutting","priceModifier":5000},{"id":"size-lg","name":"Doodh Patti","priceModifier":10000}]'::jsonb,
  '[{"id":"addon-8","name":"Extra Sugar","price":0},{"id":"addon-9","name":"Paratha","price":8000}]'::jsonb,
  TRUE, TRUE, FALSE, 8, ARRAY['chai','hot'], NULL
),
(
  '22222222-2222-2222-2222-222222222208',
  '11111111-1111-1111-1111-111111111104', 'sub-7',
  'Mango Lassi',
  'Chilled yogurt drink blended with ripe mango pulp',
  'https://images.unsplash.com/photo-1527661591475-527312dd65f5?w=800&h=600&fit=crop',
  22000, '[]'::jsonb,
  '[{"id":"addon-10","name":"Extra Sweet","price":3000}]'::jsonb,
  TRUE, FALSE, TRUE, 5, ARRAY['lassi','cold'], NULL
)
ON CONFLICT (id) DO UPDATE SET
  category_id = EXCLUDED.category_id,
  subcategory_id = EXCLUDED.subcategory_id,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  image = EXCLUDED.image,
  base_price = EXCLUDED.base_price,
  sizes = EXCLUDED.sizes,
  addons = EXCLUDED.addons,
  is_available = EXCLUDED.is_available,
  is_popular = EXCLUDED.is_popular,
  is_featured = EXCLUDED.is_featured,
  prep_time_minutes = EXCLUDED.prep_time_minutes,
  tags = EXCLUDED.tags,
  discount_percent = EXCLUDED.discount_percent,
  updated_at = NOW();

DELETE FROM public.ingredients;
INSERT INTO public.ingredients (name, unit, quantity, min_stock, expiry_date, supplier) VALUES
  ('Chicken', 'kg', 25, 8, '2026-12-20', 'Lahore Fresh Poultry'),
  ('Mutton', 'kg', 12, 5, '2026-12-18', 'Sadiq Meat Traders'),
  ('Basmati Rice', 'kg', 40, 10, NULL, 'Rehman Rice Mills'),
  ('Ghee', 'kg', 8, 3, NULL, 'Desi Dairy Co.'),
  ('Yogurt', 'kg', 15, 5, '2026-12-12', 'Nurpur Dairy'),
  ('Tea Leaves', 'kg', 4, 2, NULL, 'Tapal Distributors'),
  ('Tomatoes', 'kg', 20, 6, '2026-12-10', 'Local Sabzi Mandi'),
  ('Green Chillies', 'kg', 5, 2, '2026-12-09', 'Local Sabzi Mandi');

INSERT INTO public.coupons (code, description, discount_type, discount_value, min_order_amount, max_uses, used_count, is_active, expires_at) VALUES
  ('WELCOME20', '20% off your first order', 'percentage', 20, 100000, 1000, 45, TRUE, '2026-12-31'),
  ('SAVE200', 'Rs. 200 off orders over Rs. 2,000', 'fixed', 20000, 200000, 500, 120, TRUE, NULL),
  ('FREEDEL', 'Free delivery on any order', 'fixed', 15000, 80000, 200, 78, TRUE, '2026-12-31')
ON CONFLICT (code) DO UPDATE SET
  description = EXCLUDED.description,
  discount_type = EXCLUDED.discount_type,
  discount_value = EXCLUDED.discount_value,
  min_order_amount = EXCLUDED.min_order_amount,
  is_active = EXCLUDED.is_active,
  expires_at = EXCLUDED.expires_at;

INSERT INTO public.restaurant_tables (number, seats, status)
SELECT g, CASE WHEN g % 3 = 0 THEN 6 ELSE 4 END, 'available'::public.table_status
FROM generate_series(1, 12) AS g
ON CONFLICT (number) DO NOTHING;
