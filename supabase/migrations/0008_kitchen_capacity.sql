-- Admin-configured cap on how many orders can be Preparing in the kitchen at once.

ALTER TABLE public.restaurant_settings
  ADD COLUMN IF NOT EXISTS max_preparing_orders INTEGER NOT NULL DEFAULT 5;
