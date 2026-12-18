'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { resetPasswordSchema } from '@/schemas';
import { friendlyError } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { PasswordInput } from '@/components/shared/PasswordInput';
import { PasswordChecklist } from '@/components/shared/PasswordChecklist';
import { FieldError, FormAlert } from '@/components/shared/FormMessage';
import { z } from 'zod';

type ResetInput = z.infer<typeof resetPasswordSchema>;

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token') ?? '';
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ResetInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token },
  });
  // useWatch re-renders only for this field and works with the React Compiler (watch() does not).
  const password = useWatch({ control, name: 'password' }) ?? '';

  const onSubmit = async (data: ResetInput) => {
    setLoading(true);
    setFormError(null);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error ?? 'Your password was not changed.');
      toast.success('Password changed. Please sign in with your new password.');
      router.push('/login');
    } catch (err) {
      setFormError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-border/60 bg-card/80 shadow-xl backdrop-blur-xl">
      <CardHeader className="text-center">
        <h1 className="font-heading text-2xl font-semibold">Choose a new password</h1>
        <CardDescription className="text-[0.9375rem]">After saving, you will sign in with this new password.</CardDescription>
      </CardHeader>
      <CardContent>
        {!token && (
          <FormAlert title="This reset link is incomplete" className="mb-5">
            Open the link from your email again, or{' '}
            <Link href="/forgot-password" className="underline underline-offset-4">request a new one</Link>.
          </FormAlert>
        )}
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          {formError && <FormAlert title="Password not changed">{formError}</FormAlert>}
          <input type="hidden" {...register('token')} />
          <div className="space-y-1.5">
            <Label htmlFor="password">New password</Label>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              aria-invalid={!!errors.password}
              aria-describedby={`password-rules${errors.password ? ' password-error' : ''}`}
              {...register('password')}
            />
            <PasswordChecklist id="password-rules" password={password} />
            <FieldError id="password-error" message={errors.password?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">Type the new password again</Label>
            <PasswordInput
              id="confirmPassword"
              autoComplete="new-password"
              aria-invalid={!!errors.confirmPassword}
              aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined}
              {...register('confirmPassword')}
            />
            <FieldError id="confirmPassword-error" message={errors.confirmPassword?.message} />
          </div>
          <Button type="submit" size="lg" className="w-full bg-gradient-to-r from-violet-600 to-indigo-600" disabled={loading || !token}>
            {loading ? 'Saving…' : 'Save new password'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthLayout>
      <Suspense fallback={<p role="status">Loading…</p>}>
        <ResetPasswordForm />
      </Suspense>
    </AuthLayout>
  );
}
