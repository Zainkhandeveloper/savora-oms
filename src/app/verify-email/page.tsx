'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { hasSupabaseConfig, createClient } from '@/lib/supabase/client';
import MarketingNavbar from '@/components/layout/MarketingNavbar';
import MarketingFooter from '@/components/layout/MarketingFooter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'checking' | 'verified' | 'pending'>(() =>
    hasSupabaseConfig() ? 'checking' : 'pending',
  );
  const [email, setEmail] = useState(searchParams.get('email') ?? '');
  const [sending, setSending] = useState(false);
  const linkError = searchParams.get('error');

  useEffect(() => {
    if (!hasSupabaseConfig()) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email_confirmed_at) setStatus('verified');
      else setStatus('pending');
    });
  }, []);

  const resend = async () => {
    setSending(true);
    try {
      const res = await fetch('/api/v1/auth/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const raw = await res.text();
      let result: { error?: string; data?: { message?: string } } = {};
      try {
        result = raw ? JSON.parse(raw) : {};
      } catch {
        throw new Error('Could not send the confirmation email. Please try again.');
      }
      if (!res.ok) throw new Error(result.error ?? 'Could not send the confirmation email');
      toast.success(result.data?.message ?? 'Confirmation message sent.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send the confirmation email');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <MarketingNavbar />
      <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-[60vh] max-w-lg items-center px-4 py-16">
        <Card className="w-full border-border/60 bg-card/60">
          <CardHeader>
            <CardTitle><h1 className="text-2xl">Email verification</h1></CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {status === 'checking' && <p className="text-muted-foreground">Checking status...</p>}
            {status === 'verified' && (
              <>
                <p className="text-emerald-600 dark:text-emerald-400">Your email is verified. You can continue.</p>
                <Button className="bg-gradient-to-r from-violet-600 to-indigo-600" asChild>
                  <Link href="/dashboard">
                    Go to dashboard
                  </Link>
                </Button>
              </>
            )}
            {status === 'pending' && (
              <>
                <p className="text-muted-foreground">
                  We sent a confirmation message to the email address used to create the account.
                  Open that message and click the link to activate the account.
                </p>
                {linkError && <p className="text-sm text-destructive">{linkError}</p>}
                <div className="space-y-2">
                  <Label htmlFor="confirm-email">Email</Label>
                  <Input
                    id="confirm-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="name@email.com"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  disabled={sending || !email}
                  onClick={resend}
                >
                  {sending ? 'Sending...' : 'Resend confirmation email'}
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </main>
      <MarketingFooter />
    </>
  );
}

// Fix: useSearchParams() must be inside <Suspense>, otherwise `next build` fails on this page.
export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<p role="status" className="p-8 text-center">Loading…</p>}>
      <VerifyEmailContent />
    </Suspense>
  );
}
