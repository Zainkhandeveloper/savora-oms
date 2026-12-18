import { NextResponse } from 'next/server';
import type { UserRole } from '@/types';
import { hasRole, type Permission, can } from '@/lib/rbac/permissions';
import { apiError } from '@/lib/api/response';

export function requireRoles(role: UserRole | null | undefined, allowed: UserRole[]) {
  if (!hasRole(role, allowed)) {
    return apiError('Forbidden', 403);
  }
  return null;
}

export function requirePermission(role: UserRole | null | undefined, permission: Permission) {
  if (!can(role, permission)) {
    return apiError('Forbidden', 403);
  }
  return null;
}

export function unauthorized(message = 'Unauthorized') {
  return apiError(message, 401);
}

export function forbidden(message = 'Forbidden') {
  return apiError(message, 403);
}

export type GuardResult = NextResponse | null;
