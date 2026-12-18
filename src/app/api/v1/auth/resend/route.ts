import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { apiOk, apiError } from '@/lib/api/response';
import { signupFailureMessage } from '@/services/customer-signup';

const schema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? 'Invalid input', 400);

    const origin = process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;
    const supabase = await createClient();
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: parsed.data.email,
      options: { emailRedirectTo: `${origin}/auth/callback?next=/verify-email` },
    });
    if (error) return apiError(signupFailureMessage(error.message), 400);

    return apiOk({
      message: 'Confirmation message sent. Check the inbox for the email address you entered.',
    });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Could not send the confirmation email', 500);
  }
}
