import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { mapProfile } from '@/lib/mappers';
import { formatPkPhone, normalizePkPhone } from '@/lib/phone';
import type { SignupInput } from '@/schemas';

export function signupFailureMessage(message: string) {
  const lower = message.toLowerCase();
  if (lower.includes('already registered') || lower.includes('already been registered')) {
    return 'An account with this email already exists. Sign in instead.';
  }
  return message;
}

async function saveCustomerProfile(
  userId: string,
  input: Pick<SignupInput, 'firstName' | 'lastName'>,
  phone: string | null,
) {
  const admin = createAdminClient();
  await admin
    .from('profiles')
    .update({
      first_name: input.firstName,
      last_name: input.lastName,
      phone,
      role: 'customer',
    })
    .eq('id', userId);
}

/** Creates a customer and signs them in. No confirmation email. */
export async function registerCustomer(input: SignupInput) {
  const normalizedPhone = input.phone ? normalizePkPhone(input.phone) : null;
  const phone = normalizedPhone ? formatPkPhone(normalizedPhone) : null;
  const metadata = {
    first_name: input.firstName,
    last_name: input.lastName,
    phone,
    role: 'customer' as const,
  };

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: metadata,
  });
  if (error) return { ok: false as const, message: signupFailureMessage(error.message), status: 400 };
  if (!data.user) return { ok: false as const, message: 'Signup failed', status: 500 };

  await saveCustomerProfile(data.user.id, input, phone);

  const supabase = await createClient();
  const signedIn = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });
  if (signedIn.error || !signedIn.data.session) {
    return {
      ok: false as const,
      message: 'Account created. Sign in with the email and password you just entered.',
      status: 400,
    };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .maybeSingle();

  return {
    ok: true as const,
    status: 201,
    user: profile
      ? mapProfile(profile, true)
      : {
          id: data.user.id,
          email: input.email,
          firstName: input.firstName,
          lastName: input.lastName,
          role: 'customer' as const,
          emailVerified: true,
        },
    accessToken: signedIn.data.session.access_token,
    message: 'Account created. You are signed in.',
  };
}
