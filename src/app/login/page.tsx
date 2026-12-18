import { AuthLayout } from '@/components/layout/AuthLayout';
import { LoginForm } from '@/features/auth/LoginForm';

export const metadata = { title: 'Sign In' };

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  return (
    <AuthLayout>
      <LoginFormWrapper searchParams={searchParams} />
    </AuthLayout>
  );
}

async function LoginFormWrapper({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const params = await searchParams;
  return <LoginForm redirectTo={params.redirect} />;
}
