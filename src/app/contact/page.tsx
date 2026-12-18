'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import MarketingNavbar from '@/components/layout/MarketingNavbar';
import MarketingFooter from '@/components/layout/MarketingFooter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { siteConfig } from '@/lib/config';
import { Mail, Phone, MapPin, Clock } from 'lucide-react';
import { FieldError, FormAlert } from '@/components/shared/FormMessage';
import { friendlyError } from '@/lib/errors';

export default function ContactPage() {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('General inquiry');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string; message?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSent(false);
    // HCI (error prevention): clear, specific messages next to each field
    const next: typeof errors = {};
    if (name.trim().length < 2) next.name = 'Enter your name.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Enter an email address like name@example.com, so we can reply.';
    if (message.trim().length < 10) next.message = 'Write a short message (at least 10 characters).';
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(next.name ? 'contact-name' : next.email ? 'contact-email' : 'contact-message')?.focus();
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'contact', name, email, subject, message }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? 'Your message was not sent.');
      toast.success('Message sent');
      setSent(true);
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setFormError(friendlyError(err, 'Your message was not sent.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <MarketingNavbar />
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-bold">Contact Us</h1>
        <p className="mt-3 text-lg text-muted-foreground">Questions, feedback or a large order? Send us a message or call us.</p>

        <div className="mt-12 grid gap-8 lg:grid-cols-2">
          <Card className="border-border/60 bg-card/60">
            <CardContent className="space-y-6 p-6">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 shrink-0 text-violet-700 dark:text-violet-300" aria-hidden="true" />
                <a href={`mailto:${siteConfig.email}`} className="underline-offset-4 hover:underline"><span className="sr-only">Email: </span>{siteConfig.email}</a>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-5 w-5 shrink-0 text-violet-700 dark:text-violet-300" aria-hidden="true" />
                <a href={`tel:${siteConfig.phone.replace(/[^+\d]/g, '')}`} className="underline-offset-4 hover:underline"><span className="sr-only">Phone: </span>{siteConfig.phone}</a>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 shrink-0 text-violet-700 dark:text-violet-300" aria-hidden="true" />
                <span><span className="sr-only">Address: </span>{siteConfig.address}</span>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 shrink-0 text-violet-700 dark:text-violet-300" aria-hidden="true" />
                <span><span className="sr-only">Opening hours: </span>{siteConfig.openingHours}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/60 bg-card/60">
            <CardContent className="p-6">
              <h2 className="mb-4 text-xl font-semibold">Send us a message</h2>
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {sent && (
                  <FormAlert variant="success" title="Thank you, your message was sent.">
                    We usually reply within one working day.
                  </FormAlert>
                )}
                {formError && <FormAlert title="Message not sent">{formError}</FormAlert>}
                <div className="space-y-1.5">
                  <Label htmlFor="contact-name">Your name</Label>
                  <Input
                    id="contact-name"
                    autoComplete="name"
                    aria-invalid={!!errors.name}
                    aria-describedby={errors.name ? 'contact-name-error' : undefined}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                  <FieldError id="contact-name-error" message={errors.name} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contact-email">Your email</Label>
                  <Input
                    id="contact-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? 'contact-email-error' : undefined}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <FieldError id="contact-email-error" message={errors.email} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contact-subject">Subject (optional)</Label>
                  <Input id="contact-subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="contact-message">Message</Label>
                  <Textarea
                    id="contact-message"
                    className="min-h-[140px]"
                    maxLength={2000}
                    aria-invalid={!!errors.message}
                    aria-describedby={`contact-message-count${errors.message ? ' contact-message-error' : ''}`}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                  <p id="contact-message-count" className="text-right text-sm text-muted-foreground">
                    {message.length} / 2000 characters
                  </p>
                  <FieldError id="contact-message-error" message={errors.message} />
                </div>
                <Button
                  type="submit"
                  size="lg"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-violet-600 to-indigo-600"
                >
                  {loading ? 'Sending…' : 'Send message'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
      <MarketingFooter />
    </>
  );
}
