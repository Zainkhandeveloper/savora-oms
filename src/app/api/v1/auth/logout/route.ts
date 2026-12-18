import { createClient } from '@/lib/supabase/server';
import { apiOk, apiError } from '@/lib/api/response';

export async function POST() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
    return apiOk({ success: true });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Logout failed', 500);
  }
}
