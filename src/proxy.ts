import { NextResponse, type NextRequest } from 'next/server';
import { hasSessionCookie, updateSession } from '@/lib/supabase/middleware';
import { portalRoles, roleHome } from '@/lib/rbac/permissions';
import type { UserRole } from '@/types';

const publicExact = new Set([
  '/',
  '/menu',
  '/restaurants',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
  '/cart',
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/auth/callback',
]);

const authRoutes = new Set(['/login', '/signup', '/forgot-password']);

const legacyLoginPaths = new Set(['/admin/login', '/staff/login', '/kitchen/login']);

function isPublic(pathname: string) {
  if (publicExact.has(pathname)) return true;
  if (pathname.startsWith('/menu/')) return true;
  return false;
}

function requiredRoles(pathname: string): UserRole[] | null {
  for (const [prefix, roles] of Object.entries(portalRoles)) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return roles;
  }
  if (pathname.startsWith('/checkout') || pathname.startsWith('/orders/')) {
    return ['customer', 'waiter', 'kitchen', 'cashier', 'manager', 'admin', 'superadmin'];
  }
  return null;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // Old portal logins → single /login (preserve redirect if present)
  if (legacyLoginPaths.has(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.next();
  }

  const roles = requiredRoles(pathname);
  const publicPage = isPublic(pathname) || authRoutes.has(pathname);

  // Performance: visitors without a session cookie cannot be signed in, so skip the
  // Supabase calls entirely. Public pages render straight away; protected ones go to login.
  if (!hasSessionCookie(request)) {
    if (publicPage) return NextResponse.next();
    if (roles || pathname.startsWith('/orders/')) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  const { supabase, user, supabaseResponse } = await updateSession(request);

  // Public pages only need the session cookie kept fresh (done above), not the role.
  // The profile lookup is a database round-trip, so it is skipped here.
  if (isPublic(pathname) && !authRoutes.has(pathname)) {
    return supabaseResponse;
  }

  let role: UserRole | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();
    role = (profile?.role as UserRole) ?? null;
  }

  if (authRoutes.has(pathname) && user && role) {
    return NextResponse.redirect(new URL(roleHome[role], request.url));
  }

  if (isPublic(pathname) || authRoutes.has(pathname)) {
    return supabaseResponse;
  }

  const superadminHidden = [
    '/admin/staff',
    '/admin/inventory',
    '/admin/coupons',
    '/admin/payments',
    '/admin/settings',
  ];
  if (
    role === 'superadmin' &&
    superadminHidden.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  ) {
    return NextResponse.redirect(new URL('/admin', request.url));
  }

  if (roles) {
    if (!user || !role) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (!roles.includes(role)) {
      return NextResponse.redirect(new URL(roleHome[role], request.url));
    }
  } else if (pathname.startsWith('/orders/') && !user) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
