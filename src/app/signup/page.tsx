import { AuthLayout } from '@/components/layout/AuthLayout';
import { SignupForm } from '@/features/auth/SignupForm';

export const metadata = { title: 'Sign Up' };

export default function SignupPage() {
  return (
    <AuthLayout>
      <SignupForm />
    </AuthLayout>
  );
}
