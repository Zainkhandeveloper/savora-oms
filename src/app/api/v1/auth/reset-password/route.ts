import { createClient } from '@/lib/supabase/server';
import { apiOk, apiError } from '@/lib/api/response';
import { z } from 'zod';

const schema = z
  .object({
    password: z.string().min(8),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? 'Invalid input', 400);

    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) return apiError(error.message, 400);

    return apiOk({ message: 'Password updated' });
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Failed', 500);
  }
}
