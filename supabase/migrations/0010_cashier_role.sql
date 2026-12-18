-- Counter staff who confirm cash and cash-on-delivery payments.
ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'cashier';
