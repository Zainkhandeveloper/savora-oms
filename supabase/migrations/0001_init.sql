-- ROMS / Savora OMS — initial schema
-- Run in Supabase SQL editor or via supabase db push

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE public.user_role AS ENUM (
  'superadmin',
  'admin',
  'manager',
  'waiter',
  'kitchen',
  'customer'
);

CREATE TYPE public.order_type AS ENUM ('dine-in', 'takeaway', 'delivery');

CREATE TYPE public.order_status AS ENUM (
  'pending',
  'confirmed',
  'preparing',
  'ready',
  'out-for-delivery',
  'delivered',
  'completed',
  'cancelled'
);

CREATE TYPE public.payment_method AS ENUM ('card', 'cash', 'cod', 'wallet');
CREATE TYPE public.payment_status AS ENUM ('pending', 'paid', 'failed', 'refunded');
CREATE TYPE public.table_status AS ENUM ('available', 'occupied', 'reserved', 'cleaning');
CREATE TYPE public.discount_type AS ENUM ('percentage', 'fixed');

-- Profiles (1:1 with auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  first_name TEXT NOT NULL DEFAULT '',
  last_name TEXT NOT NULL DEFAULT '',
  phone TEXT,
  role public.user_role NOT NULL DEFAULT 'customer',
  wallet_balance INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  line1 TEXT NOT NULL,
  line2 TEXT,
  city TEXT NOT NULL,
  postcode TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  subcategories JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.categories (id) ON DELETE CASCADE,
  subcategory_id TEXT,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  base_price INTEGER NOT NULL DEFAULT 0,
  sizes JSONB NOT NULL DEFAULT '[]'::jsonb,
  addons JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  prep_time_minutes INTEGER NOT NULL DEFAULT 15,
  tags TEXT[] NOT NULL DEFAULT '{}',
  discount_percent NUMERIC(5, 2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'kg',
  quantity NUMERIC(12, 2) NOT NULL DEFAULT 0,
  min_stock NUMERIC(12, 2) NOT NULL DEFAULT 0,
  expiry_date DATE,
  supplier TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.restaurant_tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  number INTEGER NOT NULL UNIQUE,
  seats INTEGER NOT NULL DEFAULT 4,
  status public.table_status NOT NULL DEFAULT 'available',
  current_order_id UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL DEFAULT '',
  type public.order_type NOT NULL,
  status public.order_status NOT NULL DEFAULT 'pending',
  subtotal INTEGER NOT NULL DEFAULT 0,
  tax INTEGER NOT NULL DEFAULT 0,
  delivery_fee INTEGER NOT NULL DEFAULT 0,
  discount INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  coupon_code TEXT,
  table_number TEXT,
  delivery_address JSONB,
  notes TEXT,
  payment_method public.payment_method NOT NULL DEFAULT 'cash',
  payment_status public.payment_status NOT NULL DEFAULT 'pending',
  stripe_payment_intent_id TEXT,
  assigned_waiter_id UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'high')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.restaurant_tables
  ADD CONSTRAINT restaurant_tables_current_order_fk
  FOREIGN KEY (current_order_id) REFERENCES public.orders (id) ON DELETE SET NULL;

CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders (id) ON DELETE CASCADE,
  menu_item_id UUID REFERENCES public.menu_items (id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price INTEGER NOT NULL DEFAULT 0,
  size_name TEXT,
  addons JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT,
  subtotal INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE public.order_status_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders (id) ON DELETE CASCADE,
  status public.order_status NOT NULL,
  note TEXT,
  created_by UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  discount_type public.discount_type NOT NULL,
  discount_value INTEGER NOT NULL,
  min_order_amount INTEGER NOT NULL DEFAULT 0,
  max_uses INTEGER NOT NULL DEFAULT 1000,
  used_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.coupon_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id UUID NOT NULL REFERENCES public.coupons (id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders (id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.favorites (
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL REFERENCES public.menu_items (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, menu_item_id)
);

CREATE TABLE public.restaurant_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name TEXT NOT NULL DEFAULT 'Savora',
  tagline TEXT NOT NULL DEFAULT 'Authentic Pakistani Cuisine',
  email TEXT NOT NULL DEFAULT 'hello@savora.pk',
  support_email TEXT NOT NULL DEFAULT 'orders@savora.pk',
  phone TEXT NOT NULL DEFAULT '+92 300 1234567',
  address TEXT NOT NULL DEFAULT '12 Jinnah Avenue, Blue Area, Islamabad',
  currency TEXT NOT NULL DEFAULT 'pkr',
  currency_symbol TEXT NOT NULL DEFAULT 'Rs.',
  tax_rate NUMERIC(6, 4) NOT NULL DEFAULT 0.05,
  delivery_fee INTEGER NOT NULL DEFAULT 15000,
  free_delivery_threshold INTEGER NOT NULL DEFAULT 250000,
  opening_hours TEXT NOT NULL DEFAULT 'Mon–Sun: 11:00 AM – 11:00 PM',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helpers
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER menu_items_updated_at BEFORE UPDATE ON public.menu_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER ingredients_updated_at BEFORE UPDATE ON public.ingredients
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER orders_updated_at BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.auth_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT role IN ('superadmin', 'admin', 'manager', 'waiter', 'kitchen')
     FROM public.profiles WHERE id = auth.uid()),
    FALSE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_manager_plus()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT role IN ('superadmin', 'admin', 'manager')
     FROM public.profiles WHERE id = auth.uid()),
    FALSE
  );
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, first_name, last_name, phone, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    NEW.raw_user_meta_data->>'phone',
    COALESCE((NEW.raw_user_meta_data->>'role')::public.user_role, 'customer')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.next_order_number()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  n INTEGER;
BEGIN
  SELECT COUNT(*) + 1000 INTO n FROM public.orders;
  RETURN 'SV' || LPAD(n::TEXT, 4, '0');
END;
$$;

-- RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY profiles_select_own_or_staff ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_staff());
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE USING (
    id = auth.uid()
    OR public.auth_user_role() IN ('superadmin', 'admin')
  );
CREATE POLICY profiles_admin_all ON public.profiles
  FOR ALL USING (public.auth_user_role() IN ('superadmin', 'admin'));

-- Addresses
CREATE POLICY addresses_own ON public.addresses
  FOR ALL USING (user_id = auth.uid() OR public.is_manager_plus());

-- Categories & menu — public read
CREATE POLICY categories_public_read ON public.categories
  FOR SELECT USING (TRUE);
CREATE POLICY categories_manage ON public.categories
  FOR ALL USING (public.is_manager_plus());

CREATE POLICY menu_public_read ON public.menu_items
  FOR SELECT USING (TRUE);
CREATE POLICY menu_manage ON public.menu_items
  FOR ALL USING (public.is_manager_plus());

-- Ingredients
CREATE POLICY ingredients_staff_read ON public.ingredients
  FOR SELECT USING (public.is_staff());
CREATE POLICY ingredients_manage ON public.ingredients
  FOR ALL USING (public.is_manager_plus());

-- Tables
CREATE POLICY tables_staff ON public.restaurant_tables
  FOR ALL USING (public.is_staff());

-- Orders
CREATE POLICY orders_select ON public.orders
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.is_staff()
  );
CREATE POLICY orders_insert ON public.orders
  FOR INSERT WITH CHECK (
    user_id = auth.uid() OR user_id IS NULL OR public.is_staff()
  );
CREATE POLICY orders_update ON public.orders
  FOR UPDATE USING (public.is_staff() OR user_id = auth.uid());

CREATE POLICY order_items_select ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_staff())
    )
  );
CREATE POLICY order_items_insert ON public.order_items
  FOR INSERT WITH CHECK (TRUE);
CREATE POLICY order_items_manage ON public.order_items
  FOR ALL USING (public.is_staff());

CREATE POLICY order_events_select ON public.order_status_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_staff())
    )
  );
CREATE POLICY order_events_insert ON public.order_status_events
  FOR INSERT WITH CHECK (public.is_staff() OR auth.uid() IS NOT NULL);

-- Coupons
CREATE POLICY coupons_read ON public.coupons
  FOR SELECT USING (TRUE);
CREATE POLICY coupons_manage ON public.coupons
  FOR ALL USING (public.is_manager_plus());
CREATE POLICY coupon_redemptions_staff ON public.coupon_redemptions
  FOR ALL USING (public.is_staff() OR auth.uid() IS NOT NULL);

-- Favorites
CREATE POLICY favorites_own ON public.favorites
  FOR ALL USING (user_id = auth.uid());

-- Settings
CREATE POLICY settings_read ON public.restaurant_settings
  FOR SELECT USING (TRUE);
CREATE POLICY settings_manage ON public.restaurant_settings
  FOR ALL USING (public.is_manager_plus());

-- Contact
CREATE POLICY contact_insert ON public.contact_messages
  FOR INSERT WITH CHECK (TRUE);
CREATE POLICY contact_read ON public.contact_messages
  FOR SELECT USING (public.is_manager_plus());

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_status_events;
ALTER PUBLICATION supabase_realtime ADD TABLE public.restaurant_tables;

INSERT INTO public.restaurant_settings (id) VALUES (1)
ON CONFLICT (id) DO NOTHING;
