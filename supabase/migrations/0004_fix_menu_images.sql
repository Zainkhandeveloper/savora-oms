-- Fix menu item images (run in Supabase SQL Editor if DB already seeded)
UPDATE public.menu_items SET image = 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae273?w=400&h=300&fit=crop', updated_at = NOW()
WHERE id = '22222222-2222-2222-2222-222222222203'; -- Chicken Tikka

UPDATE public.menu_items SET image = 'https://images.unsplash.com/photo-1631515242808-497c9f8eb87e?w=400&h=300&fit=crop', updated_at = NOW()
WHERE id = '22222222-2222-2222-2222-222222222204'; -- Chicken Biryani

UPDATE public.menu_items SET image = 'https://images.pexels.com/photos/15014919/pexels-photo-15014919.jpeg?auto=compress&cs=tinysrgb&w=800', updated_at = NOW()
WHERE id = '22222222-2222-2222-2222-222222222206'; -- Gulab Jamun

UPDATE public.menu_items SET image = 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=800&h=600&fit=crop', updated_at = NOW()
WHERE id = '22222222-2222-2222-2222-222222222207'; -- Karak Chai

UPDATE public.menu_items SET image = 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?w=800&h=600&fit=crop', updated_at = NOW()
WHERE id = '22222222-2222-2222-2222-222222222208'; -- Mango Lassi
