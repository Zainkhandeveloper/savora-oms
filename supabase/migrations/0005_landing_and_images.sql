-- Landing page copy + correct dish images (Gulab Jamun was a mountain photo)

ALTER TABLE public.restaurant_settings
  ADD COLUMN IF NOT EXISTS hero_eyebrow TEXT NOT NULL DEFAULT 'Premium Dining Experience',
  ADD COLUMN IF NOT EXISTS hero_title TEXT NOT NULL DEFAULT 'Taste the Extraordinary',
  ADD COLUMN IF NOT EXISTS hero_subtitle TEXT NOT NULL DEFAULT 'Order dine-in, takeaway, or delivery with real-time tracking and seamless payments.',
  ADD COLUMN IF NOT EXISTS featured_title TEXT NOT NULL DEFAULT 'Featured Dishes',
  ADD COLUMN IF NOT EXISTS featured_subtitle TEXT NOT NULL DEFAULT 'Chef''s special selections';

-- Gulab Jamun: real mithai photo (Pexels), not mountains
UPDATE public.menu_items
SET image = 'https://images.pexels.com/photos/15014919/pexels-photo-15014919.jpeg?auto=compress&cs=tinysrgb&w=800',
    updated_at = NOW()
WHERE id = '22222222-2222-2222-2222-222222222206';

UPDATE public.menu_items
SET image = 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800&h=600&fit=crop',
    updated_at = NOW()
WHERE id = '22222222-2222-2222-2222-222222222201'; -- Chicken Corn Soup

UPDATE public.menu_items
SET image = 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=800&h=600&fit=crop',
    updated_at = NOW()
WHERE id = '22222222-2222-2222-2222-222222222202'; -- Seekh Kebab

UPDATE public.menu_items
SET image = 'https://images.unsplash.com/photo-1599487488170-440de7369553?w=800&h=600&fit=crop',
    updated_at = NOW()
WHERE id = '22222222-2222-2222-2222-222222222203'; -- Chicken Tikka

UPDATE public.menu_items
SET image = 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=800&h=600&fit=crop',
    updated_at = NOW()
WHERE id = '22222222-2222-2222-2222-222222222204'; -- Chicken Biryani

UPDATE public.menu_items
SET image = 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&h=600&fit=crop',
    updated_at = NOW()
WHERE id = '22222222-2222-2222-2222-222222222205'; -- Mutton Karahi

UPDATE public.menu_items
SET image = 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=800&h=600&fit=crop',
    updated_at = NOW()
WHERE id = '22222222-2222-2222-2222-222222222207'; -- Karak Chai

UPDATE public.menu_items
SET image = 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?w=800&h=600&fit=crop',
    updated_at = NOW()
WHERE id = '22222222-2222-2222-2222-222222222208'; -- Mango Lassi
