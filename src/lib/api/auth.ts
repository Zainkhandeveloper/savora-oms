import { createClient as createServerSupabase } from '@/lib/supabase/server';
import { createClient as createSupabaseJs } from '@supabase/supabase-js';
import type { SessionUser } from '@/types';
import { mapProfile } from '@/lib/mappers';

/**
 * Resolve the current user from cookie session OR Bearer token (for mobile).
 */
export async function getRequestAuth(request: Request): Promise<{
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any;
  user: SessionUser | null;
}> {
  const authHeader = request.headers.get('authorization');
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

  const supabase = bearer
    ? createSupabaseJs(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        global: { headers: { Authorization: `Bearer ${bearer}` } },
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : await createServerSupabase();

  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();
  if (!authUser) return { supabase, user: null };

  const user = await loadSessionUser(supabase, authUser.id, Boolean(authUser.email_confirmed_at));
  return { supabase, user };
}

/**
 * One query for the profile AND its restaurant name (via the restaurant_id foreign key).
 * This used to be two sequential round-trips on every authenticated API request.
 * Falls back to the plain profile query if the restaurants migration is not applied.
 */
async function loadSessionUser(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  userId: string,
  emailVerified: boolean,
): Promise<SessionUser | null> {
  const joined = await supabase
    .from('profiles')
    .select('*, restaurants(name)')
    .eq('id', userId)
    .maybeSingle();

  let profile = joined.data;
  if (joined.error) {
    const plain = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    profile = plain.data;
  }
  if (!profile) return null;

  const restaurant = Array.isArray(profile.restaurants) ? profile.restaurants[0] : profile.restaurants;
  return mapProfile(
    { ...profile, restaurant_name: restaurant?.name ?? null },
    emailVerified,
  );
}
