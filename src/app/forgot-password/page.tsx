'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { MailCheck } from 'lucide-react';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { forgotPasswordSchema, type LoginInput } from '@/schemas';
import { friendlyError } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { FieldError, FormAlert } from '@/components/shared/FormMessage';

export default function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Pick<LoginInput, 'email'>>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: Pick<LoginInput, 'email'>) => {
    setLoading(true);
    setFormError(null);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.status >= 500) throw new Error('The server could not send the email right now.');
      setSentTo(data.email);
    } catch (err) {
      setFormError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <Card className="border-border/60 bg-card/80 shadow-xl backdrop-blur-xl">
        <CardHeader className="text-center">
          <h1 className="font-heading text-2xl font-semibold">Reset your password</h1>
          <CardDescription className="text-[0.9375rem]">
            {sentTo
              ? 'Check your email for the next step.'
              : 'Enter the email you sign in with. We\u2019ll send you a link to choose a new password.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!sentTo ? (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
              {formError && <FormAlert title="Email not sent">{formError}</FormAlert>}
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                  {...register('email')}
                />
                <FieldError id="email-error" message={errors.email?.message} />
              </div>
              <Button type="submit" size="lg" className="w-full bg-gradient-to-r from-violet-600 to-indigo-600" disabled={loading}>
                {loading ? 'Sending…' : 'Send reset link'}
              </Button>
              <Button variant="ghost" className="w-full" asChild>
                <Link href="/login">Back to sign in</Link>
              </Button>
            </form>
          ) : (
            <div className="space-y-5">
              {/* HCI (closure): tell the user exactly what happened and what to do next */}
              <FormAlert variant="success" title="Check your inbox">
                If an account exists for <strong>{sentTo}</strong>, we have sent a reset link. It can take a few
                minutes. Also check your spam folder.
              </FormAlert>
              <div className="flex items-center justify-center text-muted-foreground">
                <MailCheck className="h-10 w-10" aria-hidden="true" />
              </div>
              <Button variant="outline" className="w-full" asChild>
                <Link href="/login">Back to sign in</Link>
              </Button>
              <Button variant="ghost" className="w-full" onClick={() => setSentTo(null)}>
                Use a different email
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </AuthLayout>
  );
}
