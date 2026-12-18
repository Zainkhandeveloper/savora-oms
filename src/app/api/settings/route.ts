import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import {
  getSettings,
  updateSettings,
  getTables,
  updateTable,
  createContactMessage,
} from '@/services/order-service';
import { getRequestAuth } from '@/lib/api/auth';
import { ADMIN_PLUS, can } from '@/lib/rbac/permissions';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const resource = searchParams.get('resource') ?? 'settings';
  try {
    if (resource === 'settings') {
      return NextResponse.json({ settings: await getSettings() });
    }
    if (resource === 'tables') {
      const { user } = await getRequestAuth(request);
      if (!can(user?.role, 'tables:manage')) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      return NextResponse.json({ tables: await getTables() });
    }
    return NextResponse.json({ error: 'Unknown resource' }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (body.action === 'contact') {
      await createContactMessage({
        name: body.name,
        email: body.email,
        subject: body.subject,
        message: body.message,
      });
      return NextResponse.json({ success: true });
    }
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    const body = await request.json();
    if (body.action === 'settings') {
      if (!can(user?.role, 'settings:manage')) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      const landingKeys = [
        'name',
        'tagline',
        'heroEyebrow',
        'heroTitle',
        'heroSubtitle',
        'featuredTitle',
        'featuredSubtitle',
      ] as const;
      const wantsLanding = landingKeys.some((k) => body[k] !== undefined);
      if (body.maxPreparingOrders !== undefined && !ADMIN_PLUS.includes(user!.role)) {
        delete body.maxPreparingOrders;
      }
      if (wantsLanding && !can(user?.role, 'landing:manage')) {
        // Strip branding/landing fields — managers/admins may still update ops fields
        for (const k of landingKeys) delete body[k];
      }
      const settings = await updateSettings(body);
      revalidatePath('/');
      return NextResponse.json({ settings });
    }
    if (body.action === 'table') {
      if (!can(user?.role, 'tables:manage')) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      const table = await updateTable(body.id, body);
      return NextResponse.json({ table });
    }
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed' }, { status: 500 });
  }
}
