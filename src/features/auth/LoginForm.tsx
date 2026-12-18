'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Info } from 'lucide-react';
import { loginSchema, type LoginInput } from '@/schemas';
import { useAuth } from '@/contexts/auth-context';
import { roleHome, portalRoles } from '@/lib/rbac/permissions';
import { friendlyError } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { PasswordInput } from '@/components/shared/PasswordInput';
import { FieldError, FormAlert } from '@/components/shared/FormMessage';
import type { UserRole } from '@/types';

function resolvePostLoginPath(role: UserRole, redirectTo?: string): string {
  if (redirectTo && redirectTo.startsWith('/') && !redirectTo.startsWith('//')) {
    for (const [prefix, roles] of Object.entries(portalRoles)) {
      if (
        (redirectTo === prefix || redirectTo.startsWith(`${prefix}/`)) &&
        roles.includes(role)
      ) {
        return redirectTo;
      }
    }
    if (
      redirectTo.startsWith('/checkout') ||
      redirectTo.startsWith('/orders/') ||
      redirectTo.startsWith('/menu')
    ) {
      return redirectTo;
    }
  }
  return roleHome[role];
}

export function LoginForm({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  // HCI (feedback): the sign-in error stays on screen, inside the form, until the next try
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data: LoginInput) => {
    setLoading(true);
    setFormError(null);
    try {
      const user = await login(data.email, data.password);
      toast.success(`Welcome back, ${user.firstName}!`);
      router.push(resolvePostLoginPath(user.role, redirectTo));
      router.refresh();
    } catch (err) {
      setFormError(friendlyError(err, 'We couldn\u2019t sign you in. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-border/60 bg-card/80 shadow-xl backdrop-blur-xl">
      <CardHeader className="text-center">
        <h1 className="font-heading text-2xl font-semibold">Sign in</h1>
        <CardDescription className="text-[0.9375rem]">
          Customers and staff use the same sign-in. We&apos;ll take you to the right place automatically.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          {formError && <FormAlert title="Sign-in failed">{formError}</FormAlert>}
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@example.com"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'email-error' : undefined}
              {...register('email')}
            />
            <FieldError id="email-error" message={errors.email?.message} />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link
                href="/forgot-password"
                className="inline-flex min-h-8 items-center text-sm font-medium text-violet-700 underline-offset-4 hover:underline dark:text-violet-300"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? 'password-error' : undefined}
              {...register('password')}
            />
            <FieldError id="password-error" message={errors.password?.message} />
          </div>
          <Button
            type="submit"
            size="lg"
            className="w-full bg-gradient-to-r from-violet-600 to-indigo-600"
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        <p className="mt-5 text-center text-[0.9375rem]">
          New here?{' '}
          <Link href="/signup" className="font-medium text-violet-700 underline underline-offset-4 dark:text-violet-300">
            Create an account
          </Link>
        </p>

        {/* Demo accounts kept for the project demo, but clearly separated from the real form */}
        <details className="mt-5 rounded-lg border bg-muted/40 p-3 text-sm">
          <summary className="flex cursor-pointer items-center gap-2 font-medium">
            <Info className="h-4 w-4" aria-hidden="true" />
            Demo accounts (for testing)
          </summary>
          <p className="mt-2 text-muted-foreground">
            customer@demo.com, waiter@demo.com, kitchen@demo.com, admin@demo.com. Password: Demo1234!
          </p>
        </details>
      </CardContent>
    </Card>
  );
}
