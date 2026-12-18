-- Menu recipes: link dishes to inventory ingredients (qty per serving)
-- Run in Supabase SQL Editor after prior migrations.

ALTER TABLE public.ingredients
  ADD COLUMN IF NOT EXISTS unit_kind TEXT NOT NULL DEFAULT 'weight'
    CHECK (unit_kind IN ('weight', 'piece', 'volume'));

-- Normalize known units
UPDATE public.ingredients SET unit_kind = 'piece'
WHERE lower(unit) IN ('piece', 'pieces', 'pc', 'pcs', 'unit', 'units');
UPDATE public.ingredients SET unit_kind = 'volume'
WHERE lower(unit) IN ('liter', 'litre', 'l', 'ml', 'milliliter', 'millilitre');
UPDATE public.ingredients SET unit_kind = 'weight'
WHERE lower(unit) IN ('kg', 'g', 'gram', 'grams', 'kilogram', 'kilograms');

CREATE TABLE IF NOT EXISTS public.menu_item_ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_item_id UUID NOT NULL REFERENCES public.menu_items (id) ON DELETE CASCADE,
  ingredient_id UUID NOT NULL REFERENCES public.ingredients (id) ON DELETE RESTRICT,
  quantity_per_serving NUMERIC(12, 3) NOT NULL CHECK (quantity_per_serving > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (menu_item_id, ingredient_id)
);

CREATE INDEX IF NOT EXISTS menu_item_ingredients_menu_idx
  ON public.menu_item_ingredients (menu_item_id);
CREATE INDEX IF NOT EXISTS menu_item_ingredients_ingredient_idx
  ON public.menu_item_ingredients (ingredient_id);

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS inventory_deducted BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.menu_item_ingredients ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS menu_recipes_public_read ON public.menu_item_ingredients;
CREATE POLICY menu_recipes_public_read ON public.menu_item_ingredients
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS menu_recipes_manage ON public.menu_item_ingredients;
CREATE POLICY menu_recipes_manage ON public.menu_item_ingredients
  FOR ALL USING (public.is_manager_plus());

-- Example recipe: Mutton Karahi needs 1 kg mutton (if both seed rows exist)
INSERT INTO public.menu_item_ingredients (menu_item_id, ingredient_id, quantity_per_serving)
SELECT
  '22222222-2222-2222-2222-222222222205'::uuid,
  i.id,
  1
FROM public.ingredients i
WHERE lower(i.name) = 'mutton'
ON CONFLICT (menu_item_id, ingredient_id) DO UPDATE
SET quantity_per_serving = EXCLUDED.quantity_per_serving;

INSERT INTO public.menu_item_ingredients (menu_item_id, ingredient_id, quantity_per_serving)
SELECT
  '22222222-2222-2222-2222-222222222204'::uuid,
  i.id,
  0.35
FROM public.ingredients i
WHERE lower(i.name) = 'basmati rice'
ON CONFLICT (menu_item_id, ingredient_id) DO UPDATE
SET quantity_per_serving = EXCLUDED.quantity_per_serving;

INSERT INTO public.menu_item_ingredients (menu_item_id, ingredient_id, quantity_per_serving)
SELECT
  '22222222-2222-2222-2222-222222222204'::uuid,
  i.id,
  0.4
FROM public.ingredients i
WHERE lower(i.name) = 'chicken'
ON CONFLICT (menu_item_id, ingredient_id) DO UPDATE
SET quantity_per_serving = EXCLUDED.quantity_per_serving;
