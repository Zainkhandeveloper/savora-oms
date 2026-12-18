import { createAdminClient } from '@/lib/supabase/admin';
import { randomUUID } from 'crypto';

export const MENU_IMAGES_BUCKET = 'menu-images';
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

function extFromMime(mime: string): string {
  switch (mime) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/gif':
      return 'gif';
    default:
      return 'bin';
  }
}

export type UploadFolder = 'menu' | 'categories' | 'misc';

/** Create public menu-images bucket if missing (service role). */
export async function ensureMenuImagesBucket() {
  const supabase = createAdminClient();
  const { data: buckets, error: listError } = await supabase.storage.listBuckets();
  if (listError) throw new Error(listError.message);

  const exists = (buckets ?? []).some(
    (b) => b.id === MENU_IMAGES_BUCKET || b.name === MENU_IMAGES_BUCKET,
  );
  if (exists) return;

  const { error } = await supabase.storage.createBucket(MENU_IMAGES_BUCKET, {
    public: true,
    fileSizeLimit: MAX_IMAGE_BYTES,
    allowedMimeTypes: [...ALLOWED_IMAGE_TYPES],
  });

  if (error) {
    const msg = error.message.toLowerCase();
    // Race / already created in dashboard
    if (msg.includes('already') || msg.includes('exists') || msg.includes('duplicate')) {
      return;
    }
    throw new Error(
      `Storage bucket missing. Create a public bucket named "${MENU_IMAGES_BUCKET}" in Supabase → Storage, or run supabase/migrations/0002_storage.sql. (${error.message})`,
    );
  }
}

export async function uploadMenuImage(file: File, folder: UploadFolder = 'menu') {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Only JPEG, PNG, WebP, and GIF images are allowed');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image must be 5 MB or smaller');
  }

  await ensureMenuImagesBucket();

  const supabase = createAdminClient();
  const ext = extFromMime(file.type);
  const path = `${folder}/${randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  let { error } = await supabase.storage.from(MENU_IMAGES_BUCKET).upload(path, buffer, {
    contentType: file.type,
    upsert: false,
  });

  // If bucket was just created elsewhere mid-request, recreate once and retry
  if (error?.message?.toLowerCase().includes('bucket not found')) {
    await ensureMenuImagesBucket();
    ({ error } = await supabase.storage.from(MENU_IMAGES_BUCKET).upload(path, buffer, {
      contentType: file.type,
      upsert: false,
    }));
  }

  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from(MENU_IMAGES_BUCKET).getPublicUrl(path);
  return {
    path,
    url: data.publicUrl,
    contentType: file.type,
    size: file.size,
  };
}

export async function deleteMenuImage(pathOrUrl: string) {
  const supabase = createAdminClient();
  let path = pathOrUrl;
  if (pathOrUrl.includes('/storage/v1/object/public/menu-images/')) {
    path = pathOrUrl.split('/storage/v1/object/public/menu-images/')[1] ?? pathOrUrl;
  }
  if (!path || path.startsWith('http')) return;
  await supabase.storage.from(MENU_IMAGES_BUCKET).remove([path]);
}
