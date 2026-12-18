import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const next = url.searchParams.get('next') ?? '/verify-email';
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/verify-email';

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      const failed = new URL('/verify-email', url.origin);
      failed.searchParams.set('error', 'This confirmation link is invalid or has expired. Request a new one below.');
      return NextResponse.redirect(failed);
    }
  }

  return NextResponse.redirect(new URL(safeNext, url.origin));
}
