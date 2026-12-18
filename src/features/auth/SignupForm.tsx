'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { signupSchema, type SignupInput } from '@/schemas';
import { formatPkPhone, normalizePkPhone } from '@/lib/phone';
import { friendlyError } from '@/lib/errors';
import { PhoneField } from '@/components/shared/PhoneField';
import { PasswordInput } from '@/components/shared/PasswordInput';
import { PasswordChecklist } from '@/components/shared/PasswordChecklist';
import { FieldError, FormAlert } from '@/components/shared/FormMessage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';

export function SignupForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<SignupInput>({ resolver: zodResolver(signupSchema) });

  // useWatch re-renders only for this field and works with the React Compiler (watch() does not).
  const password = useWatch({ control, name: 'password' }) ?? '';
  const phoneValue = useWatch({ control, name: 'phone' }) ?? '';

  const onSubmit = async (data: SignupInput) => {
    const normalized = data.phone ? normalizePkPhone(data.phone) : null;
    const payload = {
      ...data,
      phone: normalized ? formatPkPhone(normalized) : undefined,
    };
    setLoading(true);
    setFormError(null);
    try {
      const res = await fetch('/api/v1/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const raw = await res.text();
      let result: { error?: string; data?: { message?: string; accessToken?: string | null } } = {};
      if (raw) {
        try {
          result = JSON.parse(raw);
        } catch {
          throw new Error('Account creation did not complete. Please try again in a moment.');
        }
      }
      if (!res.ok) throw new Error(result.error ?? 'Your account could not be created.');
      toast.success(result.data?.message ?? 'Account created. You are signed in.');
      router.push(result.data?.accessToken ? '/dashboard' : '/login');
      router.refresh();
    } catch (err) {
      setFormError(friendlyError(err, 'Your account could not be created.'));
    } finally {
      setLoading(false);
    }
  };

  const field = (name: keyof SignupInput) => ({
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });

  return (
    <Card className="border-border/60 bg-card/80 shadow-xl backdrop-blur-xl">
      <CardHeader className="text-center">
        <h1 className="font-heading text-2xl font-semibold">Create your account</h1>
        <CardDescription className="text-[0.9375rem]">
          It takes about a minute. Fields marked optional can be left empty.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          {formError && <FormAlert title="Account not created">{formError}</FormAlert>}
          {/* HCI: one column on small phones so fields are not cramped */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="firstName">First name</Label>
              <Input id="firstName" autoComplete="given-name" {...field('firstName')} {...register('firstName')} />
              <FieldError id="firstName-error" message={errors.firstName?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lastName">Last name</Label>
              <Input id="lastName" autoComplete="family-name" {...field('lastName')} {...register('lastName')} />
              <FieldError id="lastName-error" message={errors.lastName?.message} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" {...field('email')} {...register('email')} />
            <FieldError id="email-error" message={errors.email?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone (optional)</Label>
            <PhoneField
              id="phone"
              error={!!errors.phone}
              value={phoneValue}
              onChange={(value) => setValue('phone', value, { shouldValidate: true })}
            />
            <FieldError id="phone-error" message={errors.phone?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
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
            <Label htmlFor="confirmPassword">Type the password again</Label>
            <PasswordInput id="confirmPassword" autoComplete="new-password" {...field('confirmPassword')} {...register('confirmPassword')} />
            <FieldError id="confirmPassword-error" message={errors.confirmPassword?.message} />
          </div>
          <Button
            type="submit"
            size="lg"
            className="w-full bg-gradient-to-r from-violet-600 to-indigo-600"
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? 'Creating your account…' : 'Create account'}
          </Button>
        </form>
        <p className="mt-5 text-center text-[0.9375rem]">
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-violet-700 underline underline-offset-4 dark:text-violet-300">
            Sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
