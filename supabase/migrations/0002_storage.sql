-- Supabase Storage for menu / category images
-- Run in SQL Editor after 0001_init.sql

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'menu-images',
  'menu-images',
  TRUE,
  5242880, -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read
DROP POLICY IF EXISTS "menu_images_public_read" ON storage.objects;
CREATE POLICY "menu_images_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'menu-images');

-- Staff (manager+) can upload
DROP POLICY IF EXISTS "menu_images_staff_insert" ON storage.objects;
CREATE POLICY "menu_images_staff_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'menu-images'
    AND COALESCE(
      (SELECT role IN ('superadmin', 'admin', 'manager')
       FROM public.profiles WHERE id = auth.uid()),
      FALSE
    )
  );

-- Staff can update/overwrite
DROP POLICY IF EXISTS "menu_images_staff_update" ON storage.objects;
CREATE POLICY "menu_images_staff_update"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'menu-images'
    AND COALESCE(
      (SELECT role IN ('superadmin', 'admin', 'manager')
       FROM public.profiles WHERE id = auth.uid()),
      FALSE
    )
  );

-- Staff can delete
DROP POLICY IF EXISTS "menu_images_staff_delete" ON storage.objects;
CREATE POLICY "menu_images_staff_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'menu-images'
    AND COALESCE(
      (SELECT role IN ('superadmin', 'admin', 'manager')
       FROM public.profiles WHERE id = auth.uid()),
      FALSE
    )
  );
