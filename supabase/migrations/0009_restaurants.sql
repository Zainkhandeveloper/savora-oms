-- Multiple restaurants. Superadmin owns the list and assigns one admin per restaurant.
-- Existing menu, orders, inventory, and staff stay on the original Savora restaurant.

CREATE TABLE IF NOT EXISTS public.restaurants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  cuisine TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  max_preparing_orders INTEGER NOT NULL DEFAULT 5,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS restaurant_id UUID REFERENCES public.restaurants (id) ON DELETE SET NULL;

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS restaurant_id UUID REFERENCES public.restaurants (id) ON DELETE CASCADE;

ALTER TABLE public.menu_items
  ADD COLUMN IF NOT EXISTS restaurant_id UUID REFERENCES public.restaurants (id) ON DELETE CASCADE;

ALTER TABLE public.ingredients
  ADD COLUMN IF NOT EXISTS restaurant_id UUID REFERENCES public.restaurants (id) ON DELETE CASCADE;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS restaurant_id UUID REFERENCES public.restaurants (id) ON DELETE SET NULL;

ALTER TABLE public.coupons
  ADD COLUMN IF NOT EXISTS restaurant_id UUID REFERENCES public.restaurants (id) ON DELETE CASCADE;

ALTER TABLE public.restaurant_tables
  ADD COLUMN IF NOT EXISTS restaurant_id UUID REFERENCES public.restaurants (id) ON DELETE CASCADE;

INSERT INTO public.restaurants (name, slug, description, phone, email, address, city)
SELECT
  s.name,
  'savora',
  s.tagline,
  s.phone,
  s.email,
  s.address,
  'Islamabad'
FROM public.restaurant_settings s
WHERE s.id = 1
  AND NOT EXISTS (SELECT 1 FROM public.restaurants);

UPDATE public.categories
SET restaurant_id = (SELECT id FROM public.restaurants WHERE slug = 'savora' LIMIT 1)
WHERE restaurant_id IS NULL;

UPDATE public.menu_items
SET restaurant_id = (SELECT id FROM public.restaurants WHERE slug = 'savora' LIMIT 1)
WHERE restaurant_id IS NULL;

UPDATE public.ingredients
SET restaurant_id = (SELECT id FROM public.restaurants WHERE slug = 'savora' LIMIT 1)
WHERE restaurant_id IS NULL;

UPDATE public.orders
SET restaurant_id = (SELECT id FROM public.restaurants WHERE slug = 'savora' LIMIT 1)
WHERE restaurant_id IS NULL;

UPDATE public.coupons
SET restaurant_id = (SELECT id FROM public.restaurants WHERE slug = 'savora' LIMIT 1)
WHERE restaurant_id IS NULL;

UPDATE public.restaurant_tables
SET restaurant_id = (SELECT id FROM public.restaurants WHERE slug = 'savora' LIMIT 1)
WHERE restaurant_id IS NULL;

UPDATE public.profiles
SET restaurant_id = (SELECT id FROM public.restaurants WHERE slug = 'savora' LIMIT 1)
WHERE restaurant_id IS NULL
  AND role IN ('admin', 'manager', 'waiter', 'kitchen');

ALTER TABLE public.restaurant_tables DROP CONSTRAINT IF EXISTS restaurant_tables_number_key;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'restaurant_tables_restaurant_number_key'
  ) THEN
    ALTER TABLE public.restaurant_tables
      ADD CONSTRAINT restaurant_tables_restaurant_number_key UNIQUE (restaurant_id, number);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS profiles_restaurant_id_idx ON public.profiles (restaurant_id);
CREATE INDEX IF NOT EXISTS menu_items_restaurant_id_idx ON public.menu_items (restaurant_id);
CREATE INDEX IF NOT EXISTS orders_restaurant_id_idx ON public.orders (restaurant_id);
