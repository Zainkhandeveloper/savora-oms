import { createClient } from '@/lib/supabase/server';
import { apiOk, apiError } from '@/lib/api/response';
import { forgotPasswordSchema } from '@/schemas';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? 'Invalid email', 400);

    const origin = process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${origin}/reset-password`,
    });
    if (error) return apiError(error.message, 400);

    return apiOk({
      message: 'If an account exists, a reset link has been sent',
    });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}
