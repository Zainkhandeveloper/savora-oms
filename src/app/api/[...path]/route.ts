import { apiError } from '@/lib/api/response';

function missing() {
  return apiError('Not found', 404);
}

export const GET = missing;
export const POST = missing;
export const PUT = missing;
export const PATCH = missing;
export const DELETE = missing;
