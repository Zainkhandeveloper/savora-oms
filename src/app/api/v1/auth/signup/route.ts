import { apiOk, apiError } from '@/lib/api/response';
import { signupSchema } from '@/schemas';
import { registerCustomer } from '@/services/customer-signup';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) return apiError(parsed.error.issues[0]?.message ?? 'Invalid input', 400);

    const result = await registerCustomer(parsed.data);
    if (!result.ok) return apiError(result.message, result.status);

    return apiOk(
      {
        user: result.user,
        accessToken: result.accessToken,
        message: result.message,
      },
      { status: result.status },
    );
  } catch (e) {
    return apiError(e instanceof Error ? e.message : 'Signup failed', 500);
  }
}
