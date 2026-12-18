import { createClient } from '@/lib/supabase/server';
import { apiOk, apiError } from '@/lib/api/response';
import { loginSchema } from '@/schemas';
import { mapProfile } from '@/lib/mappers';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? 'Invalid input', 400);

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    if (error || !data.user) return apiError(error?.message ?? 'Invalid credentials', 401);

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();

    if (!profile) return apiError('Profile not found', 404);

    return apiOk({
      user: mapProfile(profile, Boolean(data.user.email_confirmed_at)),
      accessToken: data.session?.access_token ?? null,
      refreshToken: data.session?.refresh_token ?? null,
    });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Login failed', 500);
  }
}
