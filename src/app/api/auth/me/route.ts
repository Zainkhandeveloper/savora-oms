import { NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/api/auth';

export async function GET(request: Request) {
  const { user } = await getRequestAuth(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ user });
}
