'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/contexts/auth-context';
import { PhoneField } from '@/components/shared/PhoneField';
import { FieldError, FieldHint, FormAlert } from '@/components/shared/FormMessage';
import { friendlyError } from '@/lib/errors';
import { parsePkPhone } from '@/lib/phone';

type Errors = { firstName?: string; lastName?: string; phone?: string };

export default function ProfilePage() {
  const { user, refresh } = useAuth();
  // Each field shows the account value until the user edits it (no effect copying props into state).
  const [firstNameInput, setFirstName] = useState<string | null>(null);
  const firstName = firstNameInput ?? user?.firstName ?? '';
  const [lastNameInput, setLastName] = useState<string | null>(null);
  const lastName = lastNameInput ?? user?.lastName ?? '';
  const [phoneInput, setPhone] = useState<string | null>(null);
  const phone = phoneInput ?? user?.phone ?? '';
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);


  // HCI (visibility): show when there are changes that have not been saved yet
  const dirty =
    firstName !== (user?.firstName ?? '') ||
    lastName !== (user?.lastName ?? '') ||
    phone !== (user?.phone ?? '');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    setFormError(null);
    // HCI (error prevention): check every field and show all problems at once, next to each field
    const next: Errors = {};
    if (firstName.trim().length < 2) next.firstName = 'Enter your first name (at least 2 letters).';
    if (lastName.trim().length < 2) next.lastName = 'Enter your last name (at least 2 letters).';
    const phoneCheck = parsePkPhone(phone, true);
    if (!phoneCheck.ok || !phoneCheck.value) next.phone = phoneCheck.ok ? 'Enter your phone number.' : phoneCheck.message;
    setErrors(next);
    if (Object.keys(next).length) {
      const first = next.firstName ? 'firstName' : next.lastName ? 'lastName' : 'phone';
      document.getElementById(first)?.focus();
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/customer', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName: firstName.trim(), lastName: lastName.trim(), phone: phoneCheck.ok ? phoneCheck.value : phone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Your changes were not saved.');
      toast.success('Profile saved');
      setSaved(true);
      refresh();
    } catch (err) {
      setFormError(friendlyError(err, 'Your changes were not saved.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout role="customer">
      <PageHeader title="Profile" description="Your name and phone number are used on your orders." />
      <Card className="max-w-lg border-border/60 bg-card/60">
        <CardContent className="p-6">
          <form onSubmit={handleSave} noValidate className="space-y-5">
            {formError && <FormAlert title="Not saved">{formError}</FormAlert>}
            {saved && !dirty && <FormAlert variant="success" title="Your profile has been saved." />}
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={user?.email ?? ''} readOnly aria-describedby="email-hint" className="bg-muted/50" />
              <FieldHint id="email-hint">Your email is your sign-in name and can’t be changed here.</FieldHint>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="firstName">First name</Label>
                <Input
                  id="firstName"
                  autoComplete="given-name"
                  value={firstName}
                  aria-invalid={!!errors.firstName}
                  aria-describedby={errors.firstName ? 'firstName-error' : undefined}
                  onChange={(e) => setFirstName(e.target.value)}
                />
                <FieldError id="firstName-error" message={errors.firstName} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lastName">Last name</Label>
                <Input
                  id="lastName"
                  autoComplete="family-name"
                  value={lastName}
                  aria-invalid={!!errors.lastName}
                  aria-describedby={errors.lastName ? 'lastName-error' : undefined}
                  onChange={(e) => setLastName(e.target.value)}
                />
                <FieldError id="lastName-error" message={errors.lastName} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone number</Label>
              <PhoneField id="phone" value={phone} onChange={setPhone} error={!!errors.phone} />
              <FieldError id="phone-error" message={errors.phone} />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={loading || !dirty} className="bg-gradient-to-r from-violet-600 to-indigo-600">
                {loading ? 'Saving…' : 'Save changes'}
              </Button>
              {dirty && !loading && (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setFirstName(null);
                      setLastName(null);
                      setPhone(null);
                      setErrors({});
                    }}
                  >
                    Undo changes
                  </Button>
                  <span className="text-sm text-muted-foreground" aria-live="polite">You have unsaved changes</span>
                </>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
