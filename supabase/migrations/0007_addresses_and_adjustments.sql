-- Saved map pins on customer addresses, and per-item return / complimentary adjustments.

ALTER TABLE public.addresses
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS adjustment TEXT NOT NULL DEFAULT 'none'
    CHECK (adjustment IN ('none', 'returned', 'comped')),
  ADD COLUMN IF NOT EXISTS adjustment_note TEXT,
  ADD COLUMN IF NOT EXISTS original_subtotal INTEGER;
