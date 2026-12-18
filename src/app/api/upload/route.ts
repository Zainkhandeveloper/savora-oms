import { getRequestAuth } from '@/lib/api/auth';
import { can } from '@/lib/rbac/permissions';
import { uploadMenuImage, type UploadFolder } from '@/services/storage-service';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!can(user?.role, 'menu:manage')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const form = await request.formData();
    const file = form.get('file');
    const folder = (form.get('folder') as UploadFolder) || 'menu';

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'file is required' }, { status: 400 });
    }

    const result = await uploadMenuImage(file, folder);
    return NextResponse.json({
      url: result.url,
      path: result.path,
      contentType: result.contentType,
      size: result.size,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Upload failed' },
      { status: 500 },
    );
  }
}
