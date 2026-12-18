import { getRequestAuth } from '@/lib/api/auth';
import { apiOk, apiError } from '@/lib/api/response';
import { requirePermission } from '@/lib/rbac/guards';
import { uploadMenuImage, type UploadFolder } from '@/services/storage-service';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const denied = requirePermission(user?.role, 'menu:manage');
    if (denied) return denied;

    const form = await request.formData();
    const file = form.get('file');
    const folder = (form.get('folder') as UploadFolder) || 'menu';

    if (!(file instanceof File)) {
      return apiError('file is required', 400);
    }

    const result = await uploadMenuImage(file, folder);
    return apiOk(result, { status: 201 });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Upload failed', 500);
  }
}
