import { getRequestAuth } from '@/lib/api/auth';
import { apiOk, apiError } from '@/lib/api/response';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  try {
    const { user } = await getRequestAuth(request);
    if (!user) return apiError('Unauthorized', 401);

    const supabase = await createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    return apiOk({
      user,
      accessToken: session?.access_token ?? null,
    });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}
